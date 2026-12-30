import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

// #481 (29 déc. 2026) — RECHOISIR LE MÊME FICHIER. Un navigateur n'annonce un choix que si la valeur du champ change.
// ⚠ `setFiles` de Playwright annonce TOUJOURS le choix, même identique : un essai « de bout en bout » passerait donc
//   sans le correctif. Ce qui se juge ici est la condition réelle, un champ VIDE quand le sélecteur s'ouvre.
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const LISTE = { name: 'liste.csv', mimeType: 'text/csv', buffer: Buffer.from('9000001;1;Fictif;Alex;200.B1;', 'utf8') };
const JSON_VIDE = { name: 'materiel.json', mimeType: 'application/json', buffer: Buffer.from('{"contenu":{}}', 'utf8') };
const IMAGE = {
    name: 'point.png', mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
};

/** Ouvre le sélecteur du champ par un clic, et rend ce que le champ portait à cet instant. */
async function ouvrirLeSelecteur(page, champ) {
    const [selecteur] = await Promise.all([page.waitForEvent('filechooser'), champ.evaluate((el) => el.click())]);
    return { selecteur, valeur: await champ.inputValue() };
}

async function choisirDeuxFois(page, champ, fichier) {
    const premier = await ouvrirLeSelecteur(page, champ);
    await premier.selecteur.setFiles(fichier);
    await expect.poll(() => champ.inputValue(), 'le nom du fichier lu reste visible').toContain(fichier.name);
    expect((await ouvrirLeSelecteur(page, champ)).valeur, 'vide à la réouverture').toBe('');
}

test.beforeEach(async ({ page }) => {
    test.setTimeout(90000);
    page.on('dialog', async (d) => { await d.accept(); });
    await suivreLesReactions(page);
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
});

test('la liste d\'étudiant·es : relue au second choix, l\'aperçu suit le fichier corrigé', async ({ page }) => {
    const champ = page.locator('#v2-fichierCsvEntree');
    await choisirDeuxFois(page, champ, LISTE);
    await champ.setInputFiles({ ...LISTE, buffer: Buffer.from('9000001;1;Corrige;Alex;200.B1;', 'utf8') });
    await expect(page.locator('#v2-previewZone')).toContainText('Corrige');
});

test('l\'import de données (.json, .zip)', async ({ page }) => {
    await page.evaluate(() => { window.ouvrirModalImport(); document.getElementById('fichierImport').onchange = null; });
    await choisirDeuxFois(page, page.locator('#fichierImport'), JSON_VIDE);
});

test('l\'image d\'un tampon, dans la fenêtre des tampons', async ({ page }) => {
    await page.evaluate(() => window.travauxOutils.ouvrirEditionRetroObservations());
    await choisirDeuxFois(page, page.locator('.travaux-retro-img-upload input[type="file"]').first(), IMAGE);
});

test('les résultats du bilan réflexif', async ({ page }) => {
    await page.evaluate(async () => {
        window.afficherSection('labo');
        window.afficherSousSection('labo-bilan');
    });
    await attendreRepos(page);   // l'ouverture du module redessine l'écran : un champ choisi avant elle disparaîtrait
    await page.evaluate(async () => {
        Codex.proposerAvantSuppression = async () => true;   // la fenêtre du codex (#1007) a ses propres bancs
        await window.BilanReflexif.reinitialiserDemo();   // sans questionnaire, le champ n'est pas offert
        window.BilanReflexif.afficherVue('import');
    });
    await attendreRepos(page);
    await choisirDeuxFois(page, page.locator('#bilan-file-input'), LISTE);
});

test('les quatre bibliothèques vident déjà leur champ dès le choix', async ({ page }) => {
    for (const [ouvrir, id] of [['afficherBibliothequeGrilles', 'grilles'], ['afficherBibliothequeCartouches', 'cartouches'],
        ['afficherBibliothequeEchelles', 'echelles'], ['afficherBibliothequePratiques', 'pratiques']]) {
        await page.evaluate(async (nom) => { await window[nom](); }, ouvrir);
        const champ = page.locator('#fichier-import-' + id + '-modal');
        await champ.setInputFiles(JSON_VIDE);
        await expect(page.locator('.modal-import-' + id)).toHaveCount(1);
        expect(await champ.inputValue(), id).toBe('');
    }
});
