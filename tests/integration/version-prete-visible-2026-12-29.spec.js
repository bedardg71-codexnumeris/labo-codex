import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { attendreApplication } from './harness/attendre-application.js';
import { publier, reserveDe, ouvrirServeur, jeterLesPublications } from './harness/serveur-de-publication.js';

// =======================================================================
// UNE VERSION PRÊTE SE VOIT, MÊME BANDEAU MANQUÉ (29 déc. 2026)
// =======================================================================
// Vécu par Grégoire sur l'iPad : la 1.310.0 téléchargée au complet, et aucun moyen visible de la prendre. Sa vidéo
// montre les deux bandeaux cachés d'index.html peints au début du rechargement, puis filant à droite.
//   1. ces bandeaux portent `hidden` tant que rien n'est à dire ;
//   2. une version en attente dont la réponse tarde, ou se perd, s'annonce quand même ;
//   3. « – la X est prête. Recharger » reste au bas de l'accueil, bandeau fermé, accueil redessiné.
// NON REPRODUIT ici : le défaut de peinture lui-même (Safari de l'iPad seulement). Le banc juge le remède.

const V2 = { build: '1231-2359', beta: '9.0.0' };
test.describe.configure({ mode: 'serial' });
test.setTimeout(120000);

let pubN;
let serveur;
test.beforeAll(() => { pubN = publier(); });
test.afterAll(() => jeterLesPublications());
test.beforeEach(async () => { serveur = await ouvrirServeur(pubN); });
test.afterEach(async () => { await serveur.arreter(); });

/** N+1, dont le service worker traite ses premières réponses à « etat » avec `entrave` (du code, `n` = le rang). */
function publierN1(entrave) {
    const dossier = publier({ version: V2 });
    const fichier = path.join(dossier, 'sw.js');
    const avant = readFileSync(fichier, 'utf8');
    const motif = "if (message.type === 'etat' && evenement.ports && evenement.ports[0]) {\n        evenement.waitUntil((async () => {";
    const apres = avant.replace(motif, motif + '\n            const n = self.__n = (self.__n || 0) + 1; ' + entrave);
    if (apres === avant) throw new Error('publierN1 : le motif de sw.js est à revoir');
    writeFileSync(fichier, apres);
    return dossier;
}

async function ouvrirSurLaReserve(page) {
    await page.goto(serveur.origine);
    await attendreApplication(page);
    await expect.poll(() => page.evaluate(async () => (await window.reserveHorsLigne.etat())?.complet), { timeout: 60000 }).toBe(true);
    await page.reload();
    await attendreApplication(page);
}
const verifier = (page) => page.evaluate(() => verifierMiseAJourDistante());
const attendreN1 = (page) => expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting), { timeout: 60000 }).toBe(true);

test('1 · rien à dire : les deux bandeaux portent `hidden`, dans le document servi comme à l\'écran ; pas de mention', async ({ page }) => {
    const html = readFileSync(path.join(pubN, 'index.html'), 'utf8');
    for (const id of ['bandeau-mise-a-jour', 'bandeau-session-expiree']) {
        expect(html).toMatch(new RegExp('<div id="' + id + '"[^>]* hidden>'));
    }
    await ouvrirSurLaReserve(page);
    await expect(page.locator('#bandeau-mise-a-jour')).toBeHidden();
    await expect(page.locator('#bandeau-session-expiree')).toBeHidden();
    await expect(page.locator('.accueil-pied')).toBeVisible();
    await expect(page.locator('.accueil-pied-version-prete')).toBeHidden();
});

test('2 · la mention reste, bandeau fermé et accueil redessiné ; « Recharger » y rend la version neuve', async ({ page }) => {
    await ouvrirSurLaReserve(page);
    serveur.servir(publierN1(''));
    await verifier(page);
    const bandeau = page.locator('#bandeau-mise-a-jour');
    await expect(bandeau).toBeVisible({ timeout: 60000 });
    await page.locator('#bandeau-mise-a-jour .bandeau-mise-a-jour-close').click();
    await expect(bandeau).not.toHaveClass(/\bvisible\b/);
    await page.evaluate(() => { afficherSection('evaluations'); afficherSection('accueil'); redessinerAccueilSiVisible(); });
    await verifier(page);

    const mention = page.locator('.accueil-pied-version-prete');
    await expect(mention).toBeVisible();
    await expect(mention).toHaveText('– la 9.0.0 est prête. Recharger');
    await expect(bandeau, 'un bandeau fermé ne revient pas').not.toHaveClass(/\bvisible\b/);
    for (const largeur of [820, 390]) {
        await page.setViewportSize({ width: largeur, height: 820 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), largeur + ' px').toBe(true);
        if (process.env.CAPTURES) {
            for (const clair of [false, true]) {
                await page.evaluate((c) => definirTheme(c), clair);
                await page.locator('.accueil-pied').screenshot({ path: path.join(process.env.CAPTURES, `pied-${largeur}-${clair ? 'clair' : 'sombre'}.png`) });
            }
        }
    }
    await Promise.all([page.waitForEvent('load'), mention.locator('[data-action="rechargerPage"]').click()]);
    await attendreApplication(page);
    expect(await page.evaluate(() => window.BUILD_ID)).toBe(V2.build);
    await expect(page.locator('.accueil-pied-version-prete')).toBeHidden();
});

test('3 · la version en attente répond après quatre secondes : elle s\'annonce quand même', async ({ page }) => {
    await ouvrirSurLaReserve(page);
    expect(await page.evaluate(() => window.BUILD_ID)).toBe(reserveDe(pubN).build);
    serveur.servir(publierN1('await new Promise((r) => setTimeout(r, 4000));'));
    await verifier(page);
    await attendreN1(page);
    await expect(page.locator('#bandeau-mise-a-jour')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.accueil-pied-version-prete')).toBeVisible();
});

test('4 · la version en attente ne répond JAMAIS : elle s\'annonce quand même (30 déc. 2026, l\'iPad de Grégoire)', async ({ page }) => {
    await ouvrirSurLaReserve(page);
    serveur.servir(publierN1('return;'));
    await verifier(page);
    await attendreN1(page);
    await expect(page.locator('#bandeau-mise-a-jour')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.accueil-pied-version-prete')).toHaveText('– la 9.0.0 est prête. Recharger');
    await Promise.all([page.waitForEvent('load'), page.locator('#bandeau-mise-a-jour [data-action="rechargerPage"]').click()]);
    await attendreApplication(page);
    expect(await page.evaluate(() => window.BUILD_ID)).toBe(V2.build);
    // L'ancienne réserve est encore là : elle ne s'annonce pas comme une version neuve.
    await page.evaluate(() => window.reserveHorsLigne.verifier());
    await expect(page.locator('.accueil-pied-version-prete')).toBeHidden();
});

test('5 · une version attend déjà et le réseau ne répond plus : la page rouverte l\'annonce sans l\'attendre', async ({ page }) => {
    await ouvrirSurLaReserve(page);
    serveur.servir(publierN1(''));
    await verifier(page);
    await attendreN1(page);
    serveur.detourner(() => true);   // toute demande reste sans réponse
    await page.reload();
    await expect(page.locator('#bandeau-mise-a-jour')).toBeVisible({ timeout: 15000 });
});
