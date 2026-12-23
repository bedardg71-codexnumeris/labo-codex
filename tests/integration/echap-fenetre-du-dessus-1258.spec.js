import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// =======================================================================
// #1258 (22 déc. 2026, 1.286) — ÉCHAP NE FERME QUE LA FENÊTRE DU DESSUS
// =======================================================================
//
// Le défaut (parcours 6, n° 4) : l'aide d'un « i » ouverte au-dessus de l'aperçu du codex, Échap fermait
// l'aide ET l'aperçu, et annulait la mise à jour. Les deux écoutent la touche sur le document ; l'écouteur de
// l'aide, posé au chargement, passe le premier et ferme l'aide : l'aperçu, qui passe ensuite, ne peut plus
// savoir qu'elle était ouverte. Le remède : l'aide marque la touche comme prise, l'aperçu respecte la marque.
//
// Ce banc ouvre la VRAIE fenêtre d'aperçu (`SecuriteExportPreview`, celle de « Mettre à jour le codex ») et la
// VRAIE aide (`afficherAideContextuelle`, ce que fait le clic d'un « i »), puis appuie sur la vraie touche.
// Depuis le 2 déc. 2026, l'aperçu ne porte plus de « i » à lui (son titre a une infobulle) : l'aide est donc
// ouverte ici par sa fonction, comme le ferait le « i » de n'importe quelle autre surface.

/** Ouvre l'aperçu d'un petit fichier ; `window.__issue` reçoit sa réponse (true, false) quand il se ferme. */
async function ouvrirApercu(page) {
    await page.evaluate(() => {
        const zip = new JSZip();
        zip.file('donnees.json', '{}');
        window.__issue = 'ouvert';
        window.SecuriteExportPreview.previewZipEtConfirmer(zip, 'codex', { titre: 'Mettre à jour le codex', texteConfirmer: 'Mettre à jour' })
            .then((r) => { window.__issue = r; });
    });
    await expect(page.locator('.export-preview-modal')).toBeVisible();
}

/** Ouvre l'aide d'une clé du catalogue (la première qu'un « i » de la page désigne). */
async function ouvrirAide(page) {
    const cle = await page.evaluate(() => {
        const cles = Array.from(new Set(Array.from(document.querySelectorAll('[data-aide]')).map((b) => b.getAttribute('data-aide'))));
        for (const c of cles) {
            window.afficherAideContextuelle(c, null);
            if (document.querySelector('.aide-contextuelle-modal.active')) return c;
        }
        return null;
    });
    expect(cle, 'une clé d\'aide existe dans la page').not.toBeNull();
    await expect(page.locator('.aide-contextuelle-modal.active')).toBeVisible();
}

const issue = (page) => page.evaluate(() => window.__issue);

test.beforeEach(async ({ page }) => {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
});

test('#1258 · aide ouverte au-dessus de l\'aperçu : Échap ferme l\'aide, l\'aperçu reste et rien n\'est annulé', async ({ page }) => {
    await ouvrirApercu(page);
    await ouvrirAide(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('.aide-contextuelle-modal.active')).toHaveCount(0);
    await expect(page.locator('.export-preview-modal')).toBeVisible();
    expect(await issue(page), 'l\'aperçu n\'a pas répondu : la mise à jour n\'est pas annulée').toBe('ouvert');

    // Un second Échap, l'aide fermée : c'est l'aperçu, maintenant au-dessus, qui se ferme.
    await page.keyboard.press('Escape');
    await expect(page.locator('.export-preview-modal')).toHaveCount(0);
    expect(await issue(page)).toBe(false);
});

test('#1258 · aide fermée : Échap ferme l\'aperçu, comme avant', async ({ page }) => {
    await ouvrirApercu(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('.export-preview-modal')).toHaveCount(0);
    expect(await issue(page)).toBe(false);
});

test('#1258 · aide ouverte puis fermée par son bouton : l\'Échap suivant ferme l\'aperçu', async ({ page }) => {
    await ouvrirApercu(page);
    await ouvrirAide(page);
    await page.evaluate(() => window.fermerAideContextuelle());
    await expect(page.locator('.aide-contextuelle-modal.active')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.locator('.export-preview-modal')).toHaveCount(0);
    expect(await issue(page)).toBe(false);
});

test('#1258 · pendant un parcours : le moteur prend Échap le premier, l\'aperçu reste ouvert', async ({ page }) => {
    await page.evaluate(() => {
        ParcoursMoteur.lancer({
            id: 'banc-echap-1258',
            lienSortie: 'Plus tard',
            etapes: [{ titre: 'Banc', texte: 'Une étape de banc.', geste: 'Rien à faire.', contour: () => document.getElementById('btn-codex'), atteint: () => false }]
        }, {});
    });
    await expect.poll(() => page.evaluate(() => ParcoursMoteur.actif())).toBeTruthy();
    await ouvrirApercu(page);
    await ouvrirAide(page);
    await page.keyboard.press('Escape');
    // Comme avant (fiche #1258) : le parcours se quitte, l'aide reste. L'aperçu ne se ferme pas, la mise à jour n'est pas annulée.
    await expect.poll(() => page.evaluate(() => !!ParcoursMoteur.actif())).toBe(false);
    await expect(page.locator('.export-preview-modal')).toBeVisible();
    expect(await issue(page)).toBe('ouvert');
    // Le parcours quitté, Échap revient aux fenêtres : l'aide d'abord, l'aperçu ensuite.
    await page.keyboard.press('Escape');
    await expect(page.locator('.aide-contextuelle-modal.active')).toHaveCount(0);
    await expect(page.locator('.export-preview-modal')).toBeVisible();
    expect(await issue(page)).toBe('ouvert');
});
