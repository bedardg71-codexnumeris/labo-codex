// #814 (8 déc. 2026) — LE JOURNAL DE BORD SE FERME AU DOIGT, MESURÉ AU NAVIGATEUR.
//
// Mesuré le 10 sept. 2026 sur iPad (820 × 1180) : la croix rendait 34 × 26 px et c'était le seul
// chemin. Ce banc ouvre le journal d'une évaluation de la démo, à la largeur de l'iPad, et vérifie
// ce que Vitest ne peut pas voir : la croix RENDUE fait au moins 44 × 44 px ; un toucher sur le
// voile, hors de la fenêtre, la ferme ; un toucher dans la fenêtre la laisse ouverte ; la croix
// ferme toujours.
//
// BREAK-TESTS (faits le 8 déc. 2026, sous Chromium) : `min-height: 26px` dans `.journal-modal-fermer`
// → « hauteur de la croix » rouge ; joué sur `main` d'avant (`bf22d44fa`) → « largeur de la croix »
// rouge, 34 px reçus : le défaut mesuré le 10 sept.
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racineProjet = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

test.use({ viewport: { width: 820, height: 1180 }, hasTouch: true });

async function ouvrirJournal(page) {
    const id = await page.evaluate(() => {
        const evals = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
        return evals.length ? evals[0].id : null;
    });
    expect(id, 'aucune évaluation dans la démo').not.toBeNull();
    await page.evaluate((id) => Journal.afficherJournal(id), id);
    await expect(page.locator('#journal-modal-overlay')).toHaveClass(/\bactif\b/);
}

test('#814 · le journal de bord se ferme au doigt (iPad 820 × 1180)', async ({ page }) => {
    page.on('dialog', async (d) => { await d.accept(); });
    await page.goto(indexHtml); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.activerModeDemo === 'function'
        && typeof window.Journal?.afficherJournal === 'function' && typeof window.db?.getSync === 'function');
    await page.evaluate(async () => { await window.activerModeDemo(); });
    await page.waitForFunction(() => (obtenirDonneesSelonMode('evaluationsSauvegardees') || []).length > 0);

    // La croix fait 44 × 44.
    await ouvrirJournal(page);
    const boite = await page.locator('.journal-modal-fermer').boundingBox();
    expect(boite.width, 'largeur de la croix').toBeGreaterThanOrEqual(44);
    expect(boite.height, 'hauteur de la croix').toBeGreaterThanOrEqual(44);

    // Un toucher dans la fenêtre la laisse ouverte.
    const corps = await page.locator('.journal-modal-entete h3').boundingBox();
    await page.touchscreen.tap(corps.x + 5, corps.y + 5);
    await expect(page.locator('#journal-modal-overlay')).toHaveClass(/\bactif\b/);

    // Un toucher sur le voile, hors de la fenêtre, la ferme.
    const fenetre = await page.locator('.journal-modal').boundingBox();
    await page.touchscreen.tap(fenetre.x + fenetre.width / 2, Math.max(5, fenetre.y - 20));
    await expect(page.locator('#journal-modal-overlay')).not.toHaveClass(/\bactif\b/);

    // La croix ferme toujours.
    await ouvrirJournal(page);
    await page.locator('.journal-modal-fermer').tap();
    await expect(page.locator('#journal-modal-overlay')).not.toHaveClass(/\bactif\b/);
});
