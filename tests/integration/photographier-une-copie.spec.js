import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// « PHOTOGRAPHIER UNE COPIE » (20 déc. 2026) : le trajet réel des trois lots.
//
//   1 — Liste des évaluations › « Actions… » › « Photographier » : la fenêtre s'ouvre, son bouton ouvre le sélecteur
//       (l'appareil photo sur une tablette), « Ajouter une page » en prend une autre, « Terminer » remet les pages
//       à « Préparer », élève et production préremplis ; rien n'est importé sans la confirmation de l'import.
//   2 — un ZIP déposé : ses copies entrent dans la file, reconnues par le DA ; l'écran dit le compte.
//   3 — « Envoyer » : la feuille de partage reçoit UN fichier ZIP, sans titre, dont les copies portent le vrai nom.
//
// Ce que ce banc NE juge PAS : l'appareil photo de l'iPad (`capture` est ignoré par un ordinateur) et la feuille de
// partage du système (remplacée ici par un témoin). Les deux se jugent sur l'iPad.
// Noms manifestement fictifs (règle 6).

const JPEG = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
const T = 'tphoto';
const DA = '9000001';

async function monter(page, { avecCopie = false } = {}) {
    const suivi = { dialogues: [], erreurs: [] };
    page.on('dialog', (d) => { suivi.dialogues.push(d.message()); d.dismiss().catch(() => {}); });
    page.on('pageerror', (e) => suivi.erreurs.push(`pageerror: ${e.message}`));
    await page.goto(indexHtml); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.db !== 'undefined' && window.travauxImport && window.travauxArchivage
        && window.PhotoCopie && window.travauxUI && typeof window.afficherSousSection === 'function');
    await page.evaluate(({ jpeg, T, DA, avecCopie }) => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        window.db.setSync('backupNePlusRappeler', 'true');   // le rappel de sauvegarde s'ouvrait par-dessus « Envoyer » sur une machine lente (31 déc. 2026)
        const coursId = 'cours-photo';
        window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre photo', annee: 2026, session: 'A', actif: true }]);
        window.trimestreActif = T;
        window.db.setSync('trimestreActif', T);
        window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Écriture et littérature' }]);
        window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: 'GC_P' });
        window.db.setSync('groupeCoursActif', { id: 'GC_P', trimestreId: T });
        window.db.setSync(T + '_groupesCours', [{ id: 'GC_P', trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'sommative', actif: true }]);
        window.db.setSync(T + '_groupeEtudiants', [
            { da: DA, nom: 'Fictif-Tremblay', prenom: 'Alice', groupe: '01', coursId, groupeCoursId: 'GC_P' },
            { da: '9000002', nom: 'Fictif-Roy', prenom: 'Béa', groupe: '01', coursId, groupeCoursId: 'GC_P' }
        ]);
        window.db.setSync(T + '_productions', [{ id: 'pA1', titre: 'Artefact 1', type: 'travail', ponderation: 100, groupeCoursId: 'GC_P' }]);
        window.db.setSync(T + '_evaluationsSauvegardees', []);
        window.db.setSync(T + '_fichiersTravaux', avecCopie ? [{
            id: 'FTP1', etudiantDA: DA, productionId: 'pA1', coursId, groupeCoursId: 'GC_P',
            nomFichier: 'IMG_0001.jpg', typeMIME: 'image/jpeg', tailleFichier: 150, nombrePages: 1,
            stockage: 'indexeddb', thumbnailDataUrl: '', dateImport: '2026-12-20T15:00:00.000Z', dateModification: '2026-12-20T15:00:00.000Z',
            source: 'import-local', importePar: 'single', statut: 'present'
        }] : []);
        const octets = Uint8Array.from(atob(jpeg), (c) => c.charCodeAt(0));
        const copie = new Blob([octets], { type: 'image/jpeg' });
        const original = window.travauxStockage.recupererBlob;
        window.travauxStockage.recupererBlob = async function (id) { return id === 'FTP1' ? copie : original.apply(this, arguments); };
    }, { jpeg: JPEG, T, DA, avecCopie });
    return suivi;
}

const photo = (nom) => ({ name: nom, mimeType: 'image/jpeg', buffer: Buffer.from(JPEG, 'base64') });

test('lot 1 · « Photographier » : deux pages prises depuis la ligne, remises à « Préparer » avec l\'élève et la production', async ({ page }) => {
    const suivi = await monter(page);
    await page.evaluate(() => { window.afficherSection('evaluations'); window.afficherSousSection('evaluations-liste'); });
    const selecteur = `.eval-actions-select option[value="photographier|${DA}|pA1"]`;
    await page.waitForFunction((s) => !!document.querySelector(s), selecteur, { timeout: 10000 });
    expect(await page.locator(selecteur).textContent()).toBe('Photographier');
    await page.evaluate((s) => {
        const menu = document.querySelector(s).closest('select');
        menu.value = document.querySelector(s).value;
        menu.dispatchEvent(new Event('change', { bubbles: true }));
    }, selecteur);

    const fenetre = page.locator('#overlay-photo-copie');
    await expect(fenetre.getByRole('heading')).toHaveText('Photographier une production');
    await expect(fenetre).toContainText('Production d\'Alice Fictif-Tremblay pour « Artefact 1 »');
    await expect(fenetre.getByRole('button', { name: 'Terminer' })).toBeHidden();
    // Le champ demande l'appareil photo arrière, des images seulement.
    expect(await fenetre.locator('input[type=file]').evaluate((i) => [i.accept, i.getAttribute('capture'), i.multiple])).toEqual(['image/*', 'environment', false]);

    let choix = page.waitForEvent('filechooser');
    await fenetre.getByRole('button', { name: 'Prendre la photo' }).click();
    await (await choix).setFiles(photo('image.jpg'));
    await expect(fenetre).toContainText('1 page photographiée');

    choix = page.waitForEvent('filechooser');
    await fenetre.getByRole('button', { name: 'Ajouter une page' }).click();
    await (await choix).setFiles(photo('image.jpg'));
    await expect(fenetre).toContainText('2 pages photographiées');
    if (process.env.CAPTURES_PHOTO_COPIE) await fenetre.screenshot({ path: process.env.CAPTURES_PHOTO_COPIE + '/photographier.png' });

    await fenetre.getByRole('button', { name: 'Terminer' }).click();
    await expect(fenetre).toHaveCount(0);

    const file = await page.evaluate(() => window.travauxImport.obtenirFileDAttente().map((f) => ({
        nom: f.nomFichier, da: f.etudiantDA, eleve: f.etudiantAssocie && f.etudiantAssocie.nom, production: f.productionId,
        groupe: f.groupeDocumentId, page: f.parseLea.page
    })));
    expect(file).toHaveLength(2);
    expect(file.map((f) => f.page)).toEqual([1, 2]);
    for (const f of file) {
        expect(f.nom).toMatch(/^Fictif_Tremblay_9000001_Artefact_1-p[12]_Remis_le_\d{4}-\d{2}-\d{2}_\d{2}h\d{2}m\d{2}s\.jpg$/);
        expect(f).toMatchObject({ da: DA, eleve: 'Fictif-Tremblay', production: 'pA1', groupe: '9000001_Artefact-1' });
    }
    // On est à « Préparer », et RIEN n'est importé : la confirmation reste celle de l'import.
    await expect(page.locator('#travaux-drop-zone')).toBeVisible();
    // Le menu « Production » du lot montre la production de la ligne (Grégoire, 20 déc. : il restait sur
    // « Choisir une production », et la confirmation de l'import annonçait « sans production associée »).
    await expect(page.locator('#pipeline-select-production')).toHaveValue('pA1');
    expect(await page.evaluate((T) => window.db.getSync(T + '_fichiersTravaux', []).length, T)).toBe(0);
    expect(suivi.dialogues).toEqual([]);
    expect(suivi.erreurs).toEqual([]);
});

test('lot 1 · « Annuler » ne laisse rien dans la file', async ({ page }) => {
    await monter(page);
    await page.evaluate((DA) => window.PhotoCopie.ouvrir(DA, 'pA1'), DA);
    const fenetre = page.locator('#overlay-photo-copie');
    const choix = page.waitForEvent('filechooser');
    await fenetre.getByRole('button', { name: 'Prendre la photo' }).click();
    await (await choix).setFiles(photo('image.jpg'));
    await expect(fenetre).toContainText('1 page photographiée');
    await page.keyboard.press('Escape');            // une photo est prise : Échap ne la jette pas
    await expect(fenetre).toHaveCount(1);
    await fenetre.getByRole('button', { name: 'Annuler' }).click();
    await expect(fenetre).toHaveCount(0);
    expect(await page.evaluate(() => window.travauxImport.obtenirFileDAttente().length)).toBe(0);
});

test('lot 1 · depuis « Préparer » : le bouton sous la zone, l\'étudiant·e et la production choisis dans la fenêtre', async ({ page }) => {
    const suivi = await monter(page);
    await page.evaluate(() => { window.afficherSection('evaluations'); window.afficherSousSection('evaluations-importer'); });
    await page.locator('#travaux-photographier').click();
    const fenetre = page.locator('#overlay-photo-copie');
    await expect(fenetre.getByRole('heading')).toHaveText('Photographier une production');
    expect(await fenetre.getByLabel('Étudiant·e').locator('option').allTextContents()).toEqual(['— Choisir —', 'Fictif-Roy, Béa', 'Fictif-Tremblay, Alice']);

    // Sans choix : une phrase, et le sélecteur de fichier ne s'ouvre pas.
    let ouvert = false;
    page.once('filechooser', () => { ouvert = true; });
    await fenetre.getByRole('button', { name: 'Prendre la photo' }).click();
    await expect(fenetre).toContainText('Choisis d\'abord l\'étudiant·e et la production.');
    expect(ouvert).toBe(false);

    await fenetre.getByLabel('Étudiant·e').selectOption('9000002');
    await fenetre.getByLabel('Production', { exact: true }).selectOption('pA1');
    const choix = page.waitForEvent('filechooser');
    await fenetre.getByRole('button', { name: 'Prendre la photo' }).click();
    await (await choix).setFiles(photo('image.jpg'));
    await expect(fenetre).toContainText('1 page photographiée');
    await expect(fenetre.getByLabel('Étudiant·e')).toBeDisabled();   // la copie est celle de cet élève
    await fenetre.getByRole('button', { name: 'Terminer' }).click();
    await expect(fenetre).toHaveCount(0);

    const file = await page.evaluate(() => window.travauxImport.obtenirFileDAttente().map((f) => [f.nomFichier.replace(/_Remis_le_.*/, ''), f.etudiantDA, f.productionId]));
    expect(file).toEqual([['Fictif_Roy_9000002_Artefact_1-p1', '9000002', 'pA1']]);
    // Le bouton reste offert pour la copie suivante, la file à l'écran.
    await expect(page.locator('#travaux-photographier')).toBeVisible();
    await expect(page.locator('#pipeline-select-production')).toHaveValue('pA1');
    expect(suivi.erreurs).toEqual([]);
});

test('lot 2 · un ZIP déposé dans « Préparer » : ses copies entrent dans la file, le compte est dit', async ({ page }) => {
    const suivi = await monter(page);
    await page.evaluate(() => { window.afficherSection('evaluations'); window.afficherSousSection('evaluations-importer'); });
    await expect(page.locator('#travaux-drop-zone')).toContainText('ZIP');
    const zip = await page.evaluate(async (jpeg) => {
        const octets = Uint8Array.from(atob(jpeg), (c) => c.charCodeAt(0));
        const z = new window.JSZip();
        z.file('Fictif_Tremblay_9000001_Artefact_1-p1_Remis_le_2026-12-20_10h00m00s.jpg', octets);
        z.file('Fictif_Roy_9000002_Artefact_1-p1_Remis_le_2026-12-20_10h05m00s.jpg', octets);
        z.file('__MACOSX/._Fictif_Roy.jpg', octets);
        z.file('lisezmoi.txt', 'un texte');
        return z.generateAsync({ type: 'base64' });
    }, JPEG);
    const choix = page.waitForEvent('filechooser');
    await page.locator('#travaux-drop-zone').click();
    const selecteur = await choix;
    expect(await selecteur.element().evaluate((i) => i.accept)).toContain('.zip');
    await selecteur.setFiles({ name: 'copies_Artefact 1.zip', mimeType: 'application/zip', buffer: Buffer.from(zip, 'base64') });

    await expect.poll(() => page.evaluate(() => window.travauxImport.obtenirFileDAttente().length)).toBe(2);
    const file = await page.evaluate(() => window.travauxImport.obtenirFileDAttente().map((f) => [f.etudiantDA, f.productionId]));
    expect(file).toEqual([['9000001', 'pA1'], ['9000002', 'pA1']]);
    await expect(page.getByText('ZIP « copies_Artefact 1.zip » : 2 fichiers lus, 1 écarté (format non pris en charge)')).toBeVisible();
    await expect(page.locator('.notification-details', { hasText: 'lisezmoi.txt' })).toBeVisible();
    expect(suivi.erreurs).toEqual([]);
});

test('lot 3 · « Envoyer » : la feuille de partage reçoit le ZIP des copies, sous le vrai nom même en mode anonymisé', async ({ page }) => {
    const suivi = await monter(page, { avecCopie: true });
    await page.evaluate(() => {
        window._partages = [];
        navigator.canShare = (d) => !!(d && d.files && d.files.length);
        navigator.share = async (d) => { window._partages.push({ cles: Object.keys(d), fichier: d.files[0] }); };
        if (typeof window.changerMode === 'function') window.changerMode('anonymisation');
    });
    const anonymise = await page.evaluate(() => typeof window.estModeAnonymisation === 'function' && window.estModeAnonymisation());
    await page.evaluate(() => { window.afficherSection('evaluations'); window.afficherSousSection('evaluations-exporter'); });
    const bouton = page.locator('#travaux-archivage-envoyer');
    await expect(bouton).toBeVisible();

    // Sans production choisie : une phrase, pas de fenêtre.
    await bouton.click();
    await expect(page.locator('#travaux-texte-progression')).toHaveText('Choisis une production : Luciole envoie ce que tes étudiant·es ont remis.');
    await expect(page.locator('#overlay-photo-copie')).toHaveCount(0);

    await page.locator('#travaux-archivage-production').selectOption('pA1');
    await bouton.click();
    const fenetre = page.locator('#overlay-photo-copie');
    await expect(fenetre).toContainText('1 production reçue pour « Artefact 1 » est prête.');
    expect(anonymise).toBe(true);
    await expect(fenetre).toContainText('Le mode anonymisé est actif.');
    if (process.env.CAPTURES_PHOTO_COPIE) await fenetre.screenshot({ path: process.env.CAPTURES_PHOTO_COPIE + '/envoyer.png' });
    await expect(fenetre.getByRole('button', { name: 'Télécharger' })).toBeHidden();
    await fenetre.getByRole('button', { name: 'Envoyer' }).click();
    await expect(fenetre).toHaveCount(0);

    const partage = await page.evaluate(async () => {
        const p = window._partages[0];
        const zip = await window.JSZip.loadAsync(await p.fichier.arrayBuffer());
        return { n: window._partages.length, cles: p.cles, nom: p.fichier.name, type: p.fichier.type, contenu: Object.keys(zip.files) };
    });
    expect(partage.n).toBe(1);
    expect(partage.cles).toEqual(['files']);          // ni titre ni texte (js/codex.js, 1er déc. 2026)
    expect(partage.nom).toBe('copies_Artefact 1.zip');
    expect(partage.type).toBe('application/zip');
    expect(partage.contenu).toHaveLength(1);
    expect(partage.contenu[0]).toMatch(/^Fictif_Tremblay_9000001_Artefact_1-p1_Remis_le_2026-12-20_\d{2}h00m00s\.jpg$/);
    expect(suivi.erreurs).toEqual([]);
});

test('lot 3 · sans partage de fichier dans le navigateur : « Télécharger », seul bouton', async ({ page }) => {
    await monter(page, { avecCopie: true });
    await page.evaluate(() => { navigator.canShare = undefined; });
    await page.evaluate(() => window.PhotoCopie.envoyer({ productionId: 'pA1', da: null }));
    const fenetre = page.locator('#overlay-photo-copie');
    await expect(fenetre).toContainText('Ce navigateur ne peut pas partager un fichier.');
    await expect(fenetre.getByRole('button', { name: 'Envoyer' })).toHaveCount(0);
    const telechargement = page.waitForEvent('download');
    await fenetre.getByRole('button', { name: 'Télécharger' }).click();
    expect((await telechargement).suggestedFilename()).toBe('copies_Artefact 1.zip');
    await expect(fenetre).toContainText('Téléchargement lancé.');
});
