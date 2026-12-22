import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

// IMPORTER UNE CARTOUCHE .md / .txt DEPUIS LA BIBLIOTHÈQUE (22 déc. 2026) : dans le vrai index.html, par les
// vrais champs de fichier. Contenu fictif. Le bilan lui-même : unit/cartouche-import-texte-bibliotheque.test.js.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const indexHtml = 'file://' + path.join(racine, 'index.html');
const GRILLE = { id: 'GR_IMPORT_TXT', nom: 'Grille du banc', criteres: [{ id: 'CR_A', nom: 'Structure' }, { id: 'CR_B', nom: 'Rigueur' }] };
const ECHELLE = { id: 'ECH_IMPORT_TXT', nom: 'Échelle du banc', niveaux: [{ code: 'I', nom: 'Insuffisant' }, { code: 'M', nom: 'Maîtrisé' }] };
const TEXTE = ['# Cartouche <b>du banc</b>', '', '## Structure', '**Structure (I)** : À bâtir.', '**Structure (M)** : Clair.',
    '---', '## Rigueur', '**Rigueur (I)** : À appuyer.', '**Rigueur (M)** : Appuyé.'].join('\n');
const fichier = (texte, name = 'cartouche.md') => ({ name, mimeType: 'text/markdown', buffer: Buffer.from(texte, 'utf8') });

const fenetre = (page) => page.locator('#modalImportCartoucheTexte');
const enBase = (page) => page.evaluate(async (id) => await db.get(cle('cartouches_' + id)) || [], GRILLE.id);
const choisir = async (page) => {
    await fenetre(page).getByLabel('Grille de critères').selectOption(GRILLE.id);
    await fenetre(page).getByLabel('Échelle de performance').selectOption(ECHELLE.id);
};

test.beforeEach(async ({ page }) => {
    test.setTimeout(90000);
    page.on('dialog', async (d) => { await d.accept(); });
    await suivreLesReactions(page);
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async () => { await window.activerModeDemo(); });
    await attendreRepos(page);
    await page.evaluate(async ([g, e]) => {
        Codex.proposerAvantSuppression = async () => true;   // la fenêtre du codex (#1007) a ses propres bancs
        await db.modifier(cle('grillesTemplates'), l => [...(l || []), g], []);
        await db.modifier(cle('echellesTemplates'), l => [...(l || []), e], []);
        naviguerVers('conception', 'retroactions');
    }, [GRILLE, ECHELLE]);
    await attendreRepos(page);
    await page.locator('#conception-retroactions button[data-action="afficherBibliothequeCartouches"]').click();
    await expect(page.locator('#modalBibliothequeCartouches .biblio2-fenetre')).toBeVisible();
});

test('« Importer des cartouches » : un .md crée la cartouche, rangée sous la grille choisie et montrée dans la bibliothèque', async ({ page }) => {
    await page.locator('#fichier-import-cartouches-modal').setInputFiles(fichier(TEXTE));
    await expect(fenetre(page).getByLabel('Nom de la cartouche')).toHaveValue('Cartouche <b>du banc</b>');
    await expect(fenetre(page).getByRole('button', { name: 'Créer la cartouche' })).toBeDisabled();

    await choisir(page);
    await expect(fenetre(page).getByRole('status')).toHaveText('4 commentaires reconnus sur 4.');
    if (process.env.CAPTURE_IMPORT_TEXTE) await page.screenshot({ path: process.env.CAPTURE_IMPORT_TEXTE });
    expect(await enBase(page)).toEqual([]);   // rien avant le geste
    await fenetre(page).getByRole('button', { name: 'Créer la cartouche' }).click();

    await expect(page.locator('#listeCartouchesDansBibliotheque')).toContainText('Cartouche <b>du banc</b>');
    const [c, ...autres] = await enBase(page);
    expect(autres).toEqual([]);
    expect(c).toMatchObject({ grilleId: GRILLE.id, echelleId: ECHELLE.id, criteres: GRILLE.criteres,
        commentaires: { CR_A_I: 'À bâtir.', CR_A_M: 'Clair.', CR_B_I: 'À appuyer.', CR_B_M: 'Appuyé.' } });
});

test('un écart est nommé ; « Annuler » n\'écrit rien, « Créer quand même » écrit ce qui est reconnu', async ({ page }) => {
    const texte = TEXTE.replaceAll('Rigueur', 'Orthographe');
    await page.locator('#fichier-import-cartouches-modal').setInputFiles(fichier(texte, 'cartouche.txt'));
    await choisir(page);
    await expect(fenetre(page).getByRole('status')).toContainText('Critères du fichier absents de la grille : « Orthographe ».');
    if (process.env.CAPTURE_IMPORT_TEXTE) await page.screenshot({ path: process.env.CAPTURE_IMPORT_TEXTE.replace('.png', '-ecart.png') });
    await fenetre(page).getByRole('button', { name: 'Annuler' }).click();
    await expect(fenetre(page)).toHaveCount(0);
    expect(await enBase(page)).toEqual([]);

    await page.locator('#fichier-import-cartouches-modal').setInputFiles(fichier(texte, 'cartouche.txt'));
    await choisir(page);
    await fenetre(page).getByRole('button', { name: 'Créer quand même' }).click();
    await expect.poll(async () => (await enBase(page)).map(c => Object.keys(c.commentaires))).toEqual([['CR_A_I', 'CR_A_M']]);
});

test('par « Importer le partage » : le même .md ouvre la même fenêtre ; un nom déjà pris pose la question du doublon', async ({ page }) => {
    for (let i = 0; i < 2; i++) {
        await page.locator('#partage-fichier-import').setInputFiles(fichier(TEXTE));
        await choisir(page);
        await fenetre(page).getByRole('button', { name: 'Créer la cartouche' }).click();
        if (i === 0) await expect.poll(async () => (await enBase(page)).length).toBe(1);
    }
    await page.locator('#btnDoublonRenommer').click();   // au-dessus de la bibliothèque, donc touchable
    await expect.poll(async () => new Set((await enBase(page)).map(c => c.nom)).size).toBe(2);
});

test('hors de la bibliothèque des cartouches, un .md reste refusé par l\'import d\'un partage', async ({ page }) => {
    await page.evaluate(() => fermerModalBibliothequeCartouches());
    await page.locator('#partage-fichier-import').setInputFiles(fichier(TEXTE));
    await expect(page.locator('#modalPartageRejet')).toContainText('signature ZIP absente');
    await expect(fenetre(page)).toHaveCount(0);
});
