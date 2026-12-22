import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

// #1059 (22 déc. 2026) — « Importer depuis un fichier texte », dans une cartouche DÉJÀ CRÉÉE, écrit en base.
// Dans le vrai index.html, par le vrai champ de fichier. Contenu fictif.
// Les cas de lecture : unit/cartouche-import-texte-1059.test.js.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const indexHtml = 'file://' + path.join(racine, 'index.html');
const GRILLE = { id: 'GR_1059', nom: 'Grille du banc 1059', criteres: [{ id: 'CR_A', nom: 'Structure' }, { id: 'CR_B', nom: 'Rigueur' }] };
const ECHELLE = { id: 'ECH_1059', nom: 'Échelle du banc 1059', niveaux: [{ code: 'I', nom: 'Insuffisant' }, { code: 'D', nom: 'En développement' }, { code: 'M', nom: 'Maîtrisé' }] };
const CARTOUCHE = { id: 'CART_1059', nom: 'Cartouche du banc 1059', grilleId: GRILLE.id, echelleId: ECHELLE.id,
    criteres: GRILLE.criteres, niveaux: ECHELLE.niveaux, commentaires: { CR_A_I: 'Ancien texte.' }, dansBibliotheque: true };
// La forme que remet le skill : une ligne par niveau, un niveau laissé vide (rien après les deux-points).
const TEXTE = ['# Cartouche du banc 1059', '', '## Structure', '', '**Structure (I)** : À bâtir.', '**Structure (D)** :', '**Structure (M)** : Clair.',
    '', '---', '', '## Rigueur', '', '**Rigueur (I)** : À appuyer.', '**Rigueur (D)** : En partie appuyé.', '**Rigueur (M)** : Appuyé.'].join('\n');
const fichier = (texte) => ({ name: 'cartouche.md', mimeType: 'text/markdown', buffer: Buffer.from(texte, 'utf8') });
const enBase = (page) => page.evaluate(async ([g, id]) => ((await db.get(cle('cartouches_' + g)) || []).find(c => c.id === id) || {}).commentaires, [GRILLE.id, CARTOUCHE.id]);

test.beforeEach(async ({ page }) => {
    test.setTimeout(90000);
    await suivreLesReactions(page);
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async () => { await window.activerModeDemo(); });
    await attendreRepos(page);
    await page.evaluate(async ([g, e, c]) => {
        Codex.proposerAvantSuppression = async () => true;   // la fenêtre du codex (#1007) a ses propres bancs
        await db.modifier(cle('grillesTemplates'), l => [...(l || []), g], []);
        await db.modifier(cle('echellesTemplates'), l => [...(l || []), e], []);
        await db.modifier(cle('cartouches_' + g.id), l => [...(l || []), c], []);
        naviguerVers('conception', 'retroactions');
    }, [GRILLE, ECHELLE, CARTOUCHE]);
    await attendreRepos(page);
    await page.evaluate(async ([id, g]) => { await ouvrirCartoucheDepuisListe(id, g); }, [CARTOUCHE.id, GRILLE.id]);
    await attendreRepos(page);
    await expect(page.locator('#comm_CR_A_I')).toHaveValue('Ancien texte.');
});

test('l\'import demande avant de remplacer, écrit en base, et le niveau laissé vide reste vide', async ({ page }) => {
    await page.locator('#fichier-import-txt-cartouche').setInputFiles(fichier(TEXTE));
    const question = page.locator('#overlay-ui-dialogue');
    await expect(question).toContainText('Ce fichier remplace 1 commentaire déjà écrit dans cette cartouche.');
    expect(await enBase(page)).toEqual({ CR_A_I: 'Ancien texte.' });   // rien avant la réponse
    await question.getByRole('button', { name: 'Remplacer' }).click();

    await expect.poll(async () => await enBase(page)).toEqual({
        CR_A_I: 'À bâtir.', CR_A_M: 'Clair.', CR_B_I: 'À appuyer.', CR_B_D: 'En partie appuyé.', CR_B_M: 'Appuyé.'
    });
    await expect(page.locator('#comm_CR_A_D')).toHaveValue('');
    await expect(page.locator('#comm_CR_A_M')).toHaveValue('Clair.');
    await expect(page.locator('body')).toContainText('5 commentaires importés et enregistrés');
});

test('« Annuler » à la question : la cartouche garde ce qu\'elle avait, à l\'écran et en base', async ({ page }) => {
    await page.locator('#fichier-import-txt-cartouche').setInputFiles(fichier(TEXTE));
    await page.locator('#overlay-ui-dialogue').getByRole('button', { name: 'Annuler' }).click();
    await attendreRepos(page);
    expect(await enBase(page)).toEqual({ CR_A_I: 'Ancien texte.' });
    await expect(page.locator('#comm_CR_A_I')).toHaveValue('Ancien texte.');
    await expect(page.locator('#comm_CR_B_M')).toHaveValue('');
});
