// Les bandeaux du bas, « Mode démonstration » et « MODE ANONYMISATION », amincis (1.278, 16 déc. 2026).
//
// Demande de Grégoire (16 déc. 2026, deux captures d'iPad, Annoter) : amincir ces deux bandeaux pour laisser la place
// à l'affichage. Mesuré avant (Chromium, 1 180 × 820) : 42 px (démo) et 38 px (anonymisé), 50 et 40 px réservés au bas
// du body ; la zone de travail d'Annoter et d'Évaluer retranche cette réserve de sa hauteur (`_hauteurApres`,
// js/travaux-ui.js). Après : 30 px pour les deux, et la réserve du body vaut la hauteur du bandeau.
//
// Les boutons mesuraient 26 px (22 pour « Afficher DA réels ») : la cible du doigt prend maintenant toute la hauteur
// du bandeau. Le banc touche donc le haut et le bas du bandeau, à l'aplomb de chaque commande.
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

test.setTimeout(120000);

const HAUTEUR = 30;

/** Le bandeau, la réserve du body, et ce que le doigt atteint au haut et au bas du bandeau, à l'aplomb de la commande. */
async function mesurer(page, bandeau, commande) {
    return page.evaluate(([b, c]) => {
        const boite = document.querySelector(b).getBoundingClientRect();
        const cmd = document.querySelector(c);
        const r = cmd.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const atteint = (y) => { const e = document.elementFromPoint(x, y); return !!e && (e === cmd || cmd.contains(e)); };
        return {
            hauteur: boite.height,
            bas: Math.round(window.innerHeight - boite.bottom),
            reserve: parseFloat(getComputedStyle(document.body).paddingBottom),
            haut: atteint(boite.top + 1),
            pied: atteint(boite.bottom - 1)
        };
    }, [bandeau, commande]);
}

test('le bandeau de la démo mesure 30 px, le body lui réserve sa hauteur, et « Quitter la démo » se touche sur toute la hauteur', async ({ page }) => {
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(() => window.activerModeDemo());
    await expect(page.locator('#bandeau-demo')).toBeVisible({ timeout: 30000 });

    const m = await mesurer(page, '#bandeau-demo', '#bandeau-demo button[data-action="desactiverModeDemo"]');
    expect(m.hauteur, 'la hauteur du bandeau').toBe(HAUTEUR);
    expect(m.bas, 'le bandeau est au bas de l\'écran').toBe(0);
    expect(m.reserve, 'le body réserve la hauteur du bandeau, pas plus').toBe(HAUTEUR);
    expect(m.haut, 'le haut du bandeau, à l\'aplomb du bouton, touche le bouton').toBe(true);
    expect(m.pied, 'le bas du bandeau, à l\'aplomb du bouton, touche le bouton').toBe(true);
});

test('le bandeau de l\'anonymisation mesure 30 px, le body lui réserve sa hauteur, et « Afficher DA réels » se touche sur toute la hauteur', async ({ page }) => {
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(() => changerMode('anonymisation'));
    await expect(page.locator('#bandeau-mode')).toBeVisible();

    const m = await mesurer(page, '#bandeau-mode', '.bandeau-anonymisation-label');
    expect(m.hauteur, 'la hauteur du bandeau').toBe(HAUTEUR);
    expect(m.bas, 'le bandeau est au bas de l\'écran').toBe(0);
    expect(m.reserve, 'le body réserve la hauteur du bandeau, pas plus').toBe(HAUTEUR);
    expect(m.haut, 'le haut du bandeau, à l\'aplomb de la case, touche son libellé').toBe(true);
    expect(m.pied, 'le bas du bandeau, à l\'aplomb de la case, touche son libellé').toBe(true);

    // Toucher le haut du bandeau coche bien la case (la cible élargie appartient au libellé).
    const avant = await page.locator('#checkbox-da-anonyme').isChecked();
    const boite = await page.locator('#bandeau-mode').boundingBox();
    const lib = await page.locator('.bandeau-anonymisation-label').boundingBox();
    await page.mouse.click(lib.x + lib.width - 20, boite.y + 1);
    expect(await page.locator('#checkbox-da-anonyme').isChecked()).toBe(!avant);
});
