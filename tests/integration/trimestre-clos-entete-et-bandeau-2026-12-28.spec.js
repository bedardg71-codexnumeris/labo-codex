import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import * as F from '../fixtures/portrait-fictif.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// TRIMESTRE CLOS ACTIF : LE GROUPE DE L'EN-TÊTE ET LE BANDEAU « LECTURE SEULE » (28 déc. 2026)
// =======================================================================
//
// Signalé par Grégoire sur iPad (1.307.0, mode sombre, trimestre clos actif) :
//   1. le libellé du groupe actif s'affichait EN DOUBLE dans l'en-tête. Le gel des menus d'un trimestre clos
//      (index.html, `body.mode-archive … select`) donnait 0,7 d'opacité au menu natif, que styles.css tient
//      transparent par-dessus le libellé à deux tons ; il bloquait aussi le changement de groupe ;
//   2. le bandeau du bas écrivait en blanc sur un vert clair (1,7:1 en sombre).
// Tout est fictif (tests/fixtures/portrait-fictif.js).

async function monter(page) {
    page.setDefaultTimeout(15000);
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.goto(indexHtml);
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
    await attendreApplication(page);
    const cles = F.clesEnBase('cumulative');
    cles.trimestres = cles.trimestres.map((t) => Object.assign({}, t, { actif: t.id === F.T },
        t.id === F.T ? { archive: true, dateFin: '2031-12-20' } : {}));
    cles.trimestreActif = F.T;
    await page.evaluate(async (c) => { for (const k of Object.keys(c)) await db.set(k, c[k]); }, cles);
    await page.reload();
    await attendreApplication(page);
    await page.addStyleTag({ content: '#overlay-backup-reminder { display: none !important; }' });
    await expect(page.locator('body')).toHaveClass(/mode-archive/);
}

/** Contraste WCAG entre la couleur du texte d'un élément et le fond du bandeau. */
const contraste = (page, selecteur) => page.evaluate((sel) => {
    const versRvb = (c) => {
        const toile = document.createElement('canvas'); toile.width = toile.height = 1;
        const ctx = toile.getContext('2d'); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1);
        return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
    };
    const lum = (rvb) => {
        const [r, v, b] = rvb.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
        return 0.2126 * r + 0.7152 * v + 0.0722 * b;
    };
    const fond = lum(versRvb(getComputedStyle(document.getElementById('bandeau-archive')).backgroundColor));
    const texte = lum(versRvb(getComputedStyle(document.querySelector(sel)).color));
    return (Math.max(fond, texte) + 0.05) / (Math.min(fond, texte) + 0.05);
}, selecteur);

test("trimestre clos actif : le menu du groupe reste transparent sur son libellé, et il répond", async ({ page }) => {
    await monter(page);
    const style = await page.evaluate(() => {
        const cs = getComputedStyle(document.getElementById('selectGroupeCoursHeader'));
        return { opacite: cs.opacity, pointeur: cs.pointerEvents };
    });
    expect(style.opacite, 'le menu natif ne doit pas reparaître par-dessus le libellé').toBe('0');
    expect(style.pointeur, 'changer de groupe est une consultation, permise au trimestre clos').not.toBe('none');
});

for (const [nom, clair] of [['sombre', false], ['clair', true]]) {
    test(`trimestre clos actif : le bandeau « Lecture seule » se lit en mode ${nom} (4,5:1 au moins)`, async ({ page }) => {
        await monter(page);
        await page.evaluate((c) => definirTheme(c), clair);   // definirTheme(true) = clair
        await expect(page.locator('#bandeau-archive')).toBeVisible();
        for (const sel of ['.bandeau-archive-texte', '#bandeau-archive label', '.bandeau-archive-btn']) {
            // `expect.poll` : le bouton change de couleur en fondu (0,2 s), on attend la couleur posée.
            await expect.poll(() => contraste(page, sel), { message: `${sel} en mode ${nom}`, timeout: 5000 }).toBeGreaterThanOrEqual(4.5);
        }
        if (process.env.CAPTURES) await page.locator('#bandeau-archive').screenshot({ path: path.join(process.env.CAPTURES, `bandeau-lecture-seule-${nom}.png`) });
    });
}
