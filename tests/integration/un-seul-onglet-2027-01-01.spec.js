import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// 1.322 (1er janv. 2027) — UN SEUL ONGLET À LA FOIS
// =======================================================================
//
// Constat A de l'audit du 1er janvier 2027 : une liste de plus de 25 000 caractères ne vit que dans la
// mémoire de chaque onglet (js/db.js). Deux onglets ouverts : celui qui n'a pas vu l'écriture de l'autre
// réécrivait la liste entière depuis sa copie périmée, et le travail de l'autre disparaissait sans message.
//
// La garde (en tête de js/db.js) : un onglet qui arrive pendant qu'un autre a la main n'ouvre pas la base
// et montre un écran ; « Continuer ici » fait enregistrer l'autre onglet, qui cesse d'écrire.
//
// Deux pages du MÊME contexte partagent la base et le verrou, comme deux onglets d'un navigateur.

const GROSSE = (lettre) => new Array(40000).fill(lettre).join('');
const pret = (page) => page.waitForFunction(() => window.dbReady === true, null, { timeout: 60000 });
const etat = (page) => page.evaluate(() => ({
    etat: window.ongletUnique.etat(),
    ecranCache: document.getElementById('ongletDejaOuvert').hidden,
    basePrete: window.dbReady === true
}));

test('1.322 · le deuxième onglet attend ; « Continuer ici » arrête le premier, qui ne peut plus écrire', async ({ context }) => {
    test.setTimeout(180000);
    const erreurs = [];
    const a = await context.newPage();
    a.on('pageerror', (e) => erreurs.push('A ' + e.message));
    await a.goto(indexHtml);
    await pret(a);
    expect(await etat(a)).toEqual({ etat: 'actif', ecranCache: true, basePrete: true });
    await a.evaluate((v) => { window.db.setSync('zz_essai_onglets', v); }, GROSSE('a'));

    // Le deuxième onglet : l'écran, la base fermée, aucun module de l'application lancé.
    const b = await context.newPage();
    b.on('pageerror', (e) => erreurs.push('B ' + e.message));
    await b.goto(indexHtml);
    await expect(b.locator('#ongletDejaOuvert')).toBeVisible({ timeout: 15000 });
    await expect(b.locator('#ongletDejaOuvertTitre')).toHaveText('Luciole est déjà ouverte dans un autre onglet');
    await expect(b.locator('#ongletDejaOuvertTexte')).toHaveText('Pour protéger ton travail, Luciole s\'utilise dans un seul onglet à la fois. Retourne à l\'autre onglet, ou continue ici : l\'autre onglet s\'arrêtera.');
    await expect(b.locator('#ongletDejaOuvertContinuer')).toHaveText('Continuer ici');
    await expect(b.locator('#ongletDejaOuvertContinuer')).toBeFocused();
    expect(await etat(b)).toEqual({ etat: 'attente', ecranCache: false, basePrete: false });
    expect(await b.evaluate(() => typeof window.afficherSection)).toBe('undefined');

    // Le premier onglet écrit encore pendant que le deuxième attend : c'est sa version que le deuxième lira.
    await a.evaluate((v) => { window.db.setSync('zz_essai_onglets', v); }, GROSSE('b'));

    await b.locator('#ongletDejaOuvertContinuer').click();
    await pret(b);
    await expect(b.locator('#ongletDejaOuvert')).toBeHidden();
    expect((await etat(b)).etat).toBe('actif');
    expect(await b.evaluate(() => window.db.getSync('zz_essai_onglets', '').slice(0, 3))).toBe('bbb');

    // Le premier onglet : arrêté, l'écran devant, plus aucune écriture.
    await expect(a.locator('#ongletDejaOuvert')).toBeVisible();
    expect((await etat(a)).etat).toBe('cede');
    expect(await a.evaluate(() => window.db.setSync('zz_essai_onglets', 'périmé'))).toBe(false);
    await a.evaluate(() => window.db.removeSync('zz_essai_onglets'));
    await b.evaluate((v) => { window.db.setSync('zz_essai_onglets', v); }, GROSSE('c'));
    await b.evaluate(() => window.db.flush());

    // ⭐ Le cœur du constat : l'onglet arrêté ne réécrit pas sa copie périmée par-dessus celle de l'autre.
    await a.locator('#ongletDejaOuvertContinuer').click();
    await a.waitForFunction(() => window.dbReady === true && window.ongletUnique.etat() === 'actif', null, { timeout: 60000 });
    expect(await a.evaluate(() => window.db.getSync('zz_essai_onglets', '').slice(0, 3))).toBe('ccc');
    await expect(b.locator('#ongletDejaOuvert')).toBeVisible();
    expect((await etat(b)).etat).toBe('cede');

    // Un onglet qui attend démarre de lui-même quand l'onglet actif se ferme.
    const c = await context.newPage();
    c.on('pageerror', (e) => erreurs.push('C ' + e.message));
    await c.goto(indexHtml);
    await expect(c.locator('#ongletDejaOuvert')).toBeVisible({ timeout: 15000 });
    await a.close();
    await pret(c);
    await expect(c.locator('#ongletDejaOuvert')).toBeHidden();
    expect((await etat(c)).etat).toBe('actif');
    await c.evaluate(() => window.db.removeSync('zz_essai_onglets'));
    expect(erreurs).toEqual([]);
});

test('1.322 · un seul onglet : aucun écran, la base s\'ouvre comme avant', async ({ page }) => {
    await page.goto(indexHtml);
    await pret(page);
    expect(await etat(page)).toEqual({ etat: 'actif', ecranCache: true, basePrete: true });
    await page.reload();
    await pret(page);
    expect(await etat(page)).toEqual({ etat: 'actif', ecranCache: true, basePrete: true });
});
