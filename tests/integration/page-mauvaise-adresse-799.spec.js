import { test, expect } from '@playwright/test';
import http from 'node:http';
import os from 'node:os';
import { createReadStream, existsSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import { construire } from '../../scripts/construire-publication.mjs';

// =======================================================================
// #799 — LA PAGE D'UNE MAUVAISE ADRESSE (1.294, 23 déc. 2026)
// =======================================================================
//
// Le banc construit la VRAIE publication (scripts/construire-publication.mjs) et la sert comme Netlify sert un
// site statique : le fichier s'il existe, sinon `404.html` avec le statut 404. Il lit ce que le navigateur montre
// à une adresse inconnue, à la racine et en profondeur.
// Ce qu'il imite : la règle de Netlify (documentée, pas mesurée ici ; l'aperçu de la PR n'est pas joignable du
// nuage). Ce qui reste à mesurer à la main : une adresse inconnue sur l'aperçu Netlify de la PR.

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
let publication;
let serveur;
let origine;

test.beforeAll(async () => {
    publication = mkdtempSync(path.join(os.tmpdir(), 'publication-799-'));
    construire(publication);
    serveur = http.createServer((req, res) => {
        const demande = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        const relatif = demande.endsWith('/') ? demande + 'index.html' : demande;
        let fichier = path.join(publication, relatif);
        let statut = 200;
        if (!fichier.startsWith(publication) || !existsSync(fichier) || !statSync(fichier).isFile()) {
            fichier = path.join(publication, '404.html');
            statut = 404;
            if (!existsSync(fichier)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Page not found'); return; }
        }
        res.writeHead(statut, { 'Content-Type': TYPES[path.extname(fichier)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        createReadStream(fichier).pipe(res);
    });
    await new Promise((fin) => serveur.listen(0, '127.0.0.1', fin));
    origine = 'http://127.0.0.1:' + serveur.address().port;
});
test.afterAll(async () => {
    await new Promise((fin) => serveur.close(fin));
    rmSync(publication, { recursive: true, force: true });
});

for (const adresse of ['/page-qui-n-existe-pas', '/a/b/c/ancien-lien.html', '/js/fichier-retire.js']) {
    test(`#799 · ${adresse} : la page en français, sa police et son bouton`, async ({ page }) => {
        const ratees = [];
        const erreurs = [];
        page.on('response', (r) => { if (r.status() >= 400 && new URL(r.url()).pathname !== adresse) ratees.push(r.url()); });
        page.on('requestfailed', (r) => ratees.push(r.url()));
        page.on('console', (m) => { if (m.type() === 'error' && !/status of 404/.test(m.text())) erreurs.push(m.text()); });
        page.on('pageerror', (e) => erreurs.push(String(e)));

        const reponse = await page.goto(origine + adresse);
        expect(reponse.status()).toBe(404);
        await expect(page).toHaveTitle("Cette page n'existe pas");
        await expect(page.locator('h1')).toHaveText("Cette page n'existe pas");
        await expect(page.locator('main p').first()).toHaveText("L'adresse est inexacte ou la page a été déplacée. "
            + 'Tes données ne sont pas touchées\u00a0: elles sont enregistrées dans ton navigateur, pas dans cette page.');
        await expect(page.locator('html')).toHaveAttribute('lang', 'fr-CA');

        // La police arrive même en profondeur : c'est elle qui casserait avec un chemin relatif.
        await page.evaluate(() => document.fonts.ready);
        const polices = await page.evaluate(() => [...document.fonts].filter((f) => f.family.replace(/['"]/g, '') === 'Luciole').map((f) => f.status));
        expect(polices).toContain('loaded');
        expect(polices).not.toContain('error');
        expect(ratees).toEqual([]);
        expect(erreurs).toEqual([]);

        // La page n'a rien écrit dans le navigateur.
        const traces = await page.evaluate(async () => ({ local: localStorage.length, session: sessionStorage.length,
            bases: indexedDB.databases ? (await indexedDB.databases()).length : 0 }));
        expect(traces).toEqual({ local: 0, session: 0, bases: 0 });

        // Le bouton mène à l'application, à la racine du site.
        const bouton = page.getByRole('link', { name: 'Ouvrir Luciole' });
        await expect(bouton).toBeVisible();
        const [versApp] = await Promise.all([
            page.waitForResponse((r) => new URL(r.url()).pathname === '/' && r.request().isNavigationRequest()),
            bouton.click(),
        ]);
        expect(versApp.status()).toBe(200);
        await expect(page).toHaveTitle(/Luciole/);
    });
}

test('#799 · thème sombre de l\'appareil : le texte reste lisible sur son fond', async ({ browser }) => {
    const contexte = await browser.newContext({ colorScheme: 'dark' });
    const page = await contexte.newPage();
    await page.goto(origine + '/nulle-part');
    const couleurs = await page.evaluate(() => ({ fond: getComputedStyle(document.body).backgroundColor, texte: getComputedStyle(document.body).color }));
    expect(couleurs).toEqual({ fond: 'rgb(20, 35, 26)', texte: 'rgb(228, 236, 224)' });
    await contexte.close();
});
