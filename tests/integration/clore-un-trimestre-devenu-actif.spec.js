import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// « CLORE » OFFERT SUR UN TRIMESTRE QU'ON VIENT D'ACTIVER (vécu par Grégoire sur l'iPad, 25 déc. 2026, 1.294.0)
// =======================================================================
//
// Bibliothèque des trimestres › « Activer » : le trimestre devenait actif, mais la bibliothèque ouverte ne se
// redessinait pas. L'ancien actif y restait « Actif », et le nouveau offrait encore « Activer » et ⋮ › « Clore ».
// La fenêtre de clôture s'ouvrait, se remplissait, le fichier anonymisé s'enregistrait, et le refus
// (« Impossible de clore le trimestre actif. Change de trimestre d'abord. ») ne venait qu'au dernier bouton.
//
// Ce banc juge, sur la vraie page :
//   1. la bibliothèque ouverte se redessine après « Activer » ; fermée, elle ne s'ouvre pas ;
//   2. `confirmerArchivage` refuse un trimestre actif AVANT d'ouvrir la fenêtre, avec la phrase qui existe ;
//   3. une infobulle ouverte ne reste pas par-dessus une fenêtre qui s'ouvre (règle générale, js/accompagnement.js) ;
//   4. dans la fenêtre de clôture, un guillemet ne finit ni ne commence une ligne (espaces insécables au rendu).
// Tous les noms sont inventés.

const QUITTE = 'h2032';
const VISE = 'a2031';

async function ouvrirSurDeuxTrimestres(page) {
    page.setDefaultTimeout(15000);
    await page.setViewportSize({ width: 820, height: 1180 });   // iPad en portrait
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        localStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => {
            const req = indexedDB.deleteDatabase('LaboCodexDB');
            req.onsuccess = req.onerror = req.onblocked = () => res();
            setTimeout(res, 1500);
        });
    });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async ({ QUITTE, VISE }) => {
        await db.set('trimestres', [
            { id: QUITTE, nom: 'Hiver 2032', actif: true },
            { id: VISE, nom: 'ESSAI Automne 2031' }
        ]);
        await db.set('trimestreActif', QUITTE);
    }, { QUITTE, VISE });
}

const rangee = (modale, id) => modale.locator(`.biblio2-rangee[data-biblio-item-id="${id}"]`);

test.describe('« Clore » d\'un trimestre devenu actif', () => {
    test('1. la bibliothèque ouverte se redessine après « Activer » : le nouvel actif n\'offre plus « Clore »', async ({ page }) => {
        await ouvrirSurDeuxTrimestres(page);
        await page.evaluate(() => ouvrirBibliothequeTrimestreV2());
        const modale = page.locator('#modalBibliothequeTrimestres');
        await expect(modale).toBeVisible();
        // Témoin : avant le geste, le trimestre visé offre « Activer » et « Clore ».
        await expect(modale.locator(`[data-action="confirmerArchivage"][data-param="${VISE}"]`)).toHaveCount(1);

        await modale.locator(`[data-action="changerTrimestreActifV2"][data-param="${VISE}"]`).click();

        await expect.poll(() => page.evaluate(() => db.getSync('trimestreActif'))).toBe(VISE);
        await expect(modale).toBeVisible();
        await expect(rangee(modale, VISE).locator('.biblio2-rangee-meta')).toHaveText('Actif');
        await expect(rangee(modale, QUITTE).locator('.biblio2-rangee-meta')).toHaveText('Ouvert');
        // Le nouvel actif : ni « Activer », ni « Clore », ni menu ⋮ (#1018).
        await expect(modale.locator(`[data-action="changerTrimestreActifV2"][data-param="${VISE}"]`)).toHaveCount(0);
        await expect(modale.locator(`[data-action="confirmerArchivage"][data-param="${VISE}"]`)).toHaveCount(0);
        await expect(modale.locator(`[data-param="biblio-menu-${VISE}"]`)).toHaveCount(0);
        // Le trimestre quitté reçoit les gestes d'un trimestre ouvert.
        await expect(modale.locator(`[data-action="changerTrimestreActifV2"][data-param="${QUITTE}"]`)).toHaveCount(1);
        await expect(modale.locator(`[data-action="confirmerArchivage"][data-param="${QUITTE}"]`)).toHaveCount(1);
        // Une seule bibliothèque à l'écran.
        await expect(page.locator('#modalBibliothequeTrimestres')).toHaveCount(1);
    });

    test('1 bis. depuis le menu « Trimestre actif » de la carte, la bibliothèque fermée ne s\'ouvre pas', async ({ page }) => {
        await ouvrirSurDeuxTrimestres(page);
        await page.evaluate((id) => changerTrimestreActifV2(id), VISE);
        await expect.poll(() => page.evaluate(() => db.getSync('trimestreActif'))).toBe(VISE);
        // Le redessin est synchrone dans le geste : s'il ouvrait la bibliothèque, elle serait déjà là.
        await expect(page.locator('#modalBibliothequeTrimestres')).toHaveCount(0);
    });

    test('2. « Clore » sur un trimestre actif est refusé avant la fenêtre, avec la phrase qui existe', async ({ page }) => {
        await ouvrirSurDeuxTrimestres(page);
        // Le pire cas : une bibliothèque restée sur l'ancien état (ou tout autre appelant) demande de clore l'actif.
        await page.evaluate((id) => { confirmerArchivage(id); }, QUITTE);
        await expect(page.getByText('Impossible de clore le trimestre actif. Change de trimestre d\'abord.')).toBeVisible();
        await expect(page.locator('#overlay-cloture-trimestre')).toHaveCount(0);
        // Témoin : sur un trimestre quitté, la fenêtre s'ouvre toujours.
        await page.evaluate((id) => { confirmerArchivage(id); }, VISE);
        await expect(page.locator('#overlay-cloture-trimestre')).toBeVisible();
    });

    test('4. dans la fenêtre de clôture, les guillemets tiennent à leur mot (espaces insécables)', async ({ page }) => {
        await ouvrirSurDeuxTrimestres(page);
        await page.evaluate((id) => { confirmerArchivage(id); }, VISE);
        const fenetre = page.locator('#overlay-cloture-trimestre');
        await expect(fenetre).toBeVisible();
        const textes = await fenetre.evaluate((el) => el.textContent);
        expect(textes).toContain('«\u00a0Rouvrir\u00a0»');
        expect(textes).toContain('«\u00a0ESSAI Automne 2031\u00a0»');
        expect(textes).not.toMatch(/« | »/);
    });
});

test.describe('Une fenêtre qui s\'ouvre ferme l\'infobulle', () => {
    test('3. l\'infobulle du titre « Trimestre » ne reste pas par-dessus la fenêtre de clôture', async ({ page }) => {
        await ouvrirSurDeuxTrimestres(page);
        await page.evaluate(() => { window.afficherSection('calendrier'); window.afficherSousSection('calendrier-trimestre'); });
        const titre = page.locator('#accordeon-gestion-trimestres > .accordeon-header');
        // L'appui long du doigt (400 ms) : la bulle ouverte ainsi tient jusqu'au toucher suivant, ni le survol ni le
        // focus ne la ferment. C'est elle qui pouvait rester : sur l'iPad, aucune souris ne « quitte » le repère.
        await titre.evaluate((el) => {
            const r = el.getBoundingClientRect();
            const e = new Event('touchstart', { bubbles: true, cancelable: true });
            Object.defineProperty(e, 'touches', { value: [{ clientX: r.left + 30, clientY: r.top + r.height / 2 }] });
            el.dispatchEvent(e);
        });
        const bulle = page.locator('#tooltip-bulle.tooltip-visible');
        await expect(bulle).toBeVisible();   // témoin : la bulle est ouverte avant la fenêtre
        await expect(bulle).toContainText('Ton calendrier du trimestre');

        // La fenêtre s'ouvre SANS clic (le chemin que le clic ne relisait pas) : la bulle se ferme quand même.
        await page.evaluate((id) => { confirmerArchivage(id); }, VISE);
        await expect(page.locator('#overlay-cloture-trimestre')).toBeVisible();
        await expect(bulle).toHaveCount(0);
    });
});
