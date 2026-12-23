// #1380 (23 déc. 2026, assemblage de la 1.287.0) : dans la Modélisation, on écrit SUR le document projeté.
// Avant : les règles qui superposent les canevas d'annotation visaient les seuls identifiants d'Annoter
// (`#travaux-canvas-*`) ; ceux de la Modélisation (`#model-canvas-*`) suivaient le document dans le flux, donc dessous.
// Le banc garde le fichier en mémoire : WebKit sous Linux ne range pas de Blob en base depuis file://.
// Break-test joué le 23 déc. : sans les sélecteurs `#model-canvas-*` dans styles.css, les deux finesses rougissent.
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

for (const finesse of [1, 2]) {
    test.describe('#1380 · écran ' + finesse + 'x', () => {
        test.use({ deviceScaleFactor: finesse, viewport: { width: 1180, height: 900 } });

        test('le Stylo de la Modélisation écrit sur le document', async ({ page }) => {
            const erreurs = [];
            page.on('pageerror', (e) => erreurs.push(String(e)));
            page.on('dialog', (d) => d.dismiss().catch(() => {}));
            await page.goto(indexHtml);
            await page.waitForFunction(() => window.demarrageTermine === true && window.travauxStockage && window.travauxAnnotation);
            await page.evaluate(() => {
                if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
                const blobs = {};
                window.travauxStockage.stockerBlob = async (id, blob) => { blobs[id] = blob; };
                window.travauxStockage.recupererBlob = async (id) => blobs[id];
                afficherSection('labo');
                afficherSousSection('labo-animation');
            });
            await page.locator('#labo-animation .rangee-selection-section[data-param="modelisation"]').click();
            const png = Buffer.from((await page.evaluate(() => {
                const c = document.createElement('canvas');
                c.width = 600; c.height = 800;
                const x = c.getContext('2d');
                x.fillStyle = '#ffffff'; x.fillRect(0, 0, 600, 800);
                return c.toDataURL('image/png');
            })).split(',')[1], 'base64');
            const [choix] = await Promise.all([
                page.waitForEvent('filechooser'),
                page.locator('#model-toolbar [data-action="modelisation.ouvrirFichierLocal"]').click()
            ]);
            await choix.setFiles({ name: 'banc-1380.png', mimeType: 'image/png', buffer: png });
            await page.waitForFunction(() => window.travauxAnnotation.estActif()
                && document.getElementById('model-canvas-annotation').width > 100);

            // Les trois canevas couvrent le même rectangle ; le zoom d'arrivée se pose en deux images.
            const rectangles = () => page.evaluate(() => ['document', 'surligneur', 'annotation'].map((n) => {
                const r = document.getElementById('model-canvas-' + n).getBoundingClientRect();
                return [r.x, r.y, r.width, r.height].map(Math.round).join(' ');
            }));
            await expect.poll(async () => new Set(await rectangles()).size, { message: 'trois canevas superposés' }).toBe(1);
            let avant = '';
            await expect.poll(async () => { const r = (await rectangles())[0]; const pose = r === avant; avant = r; return pose; },
                { message: 'le document est posé', intervals: [300] }).toBe(true);

            await page.evaluate(() => { window.travauxOutils.setOutilActif('stylo'); window.travauxOutils.setEpaisseurActive(3); });
            const boite = await page.locator('#model-canvas-document').boundingBox();
            const x = boite.x + boite.width * 0.3;
            const y = Math.max(boite.y, 0) + 200;
            await page.mouse.move(x, y);
            await page.mouse.down();
            await page.mouse.move(x + 60, y, { steps: 6 });
            await page.mouse.move(x + 120, y, { steps: 6 });
            await page.mouse.up();

            // Le trait posé est là où la main est passée, à l'écran.
            const trait = await page.evaluate(() => {
                const c = document.getElementById('model-canvas-annotation');
                const r = c.getBoundingClientRect();
                const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
                let g = Infinity, h = Infinity, d = -Infinity, b = -Infinity;
                for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
                    if (px[(j * c.width + i) * 4 + 3] > 60) { g = Math.min(g, i); d = Math.max(d, i); h = Math.min(h, j); b = Math.max(b, j); }
                }
                const e = r.width / c.width;
                return { gauche: r.x + g * e, droite: r.x + d * e, haut: r.y + h * e, bas: r.y + b * e };
            });
            expect(Math.abs(trait.gauche - x)).toBeLessThan(6);
            expect(Math.abs(trait.droite - (x + 120))).toBeLessThan(6);
            expect(Math.abs((trait.haut + trait.bas) / 2 - y)).toBeLessThan(6);
            expect(erreurs).toEqual([]);
        });
    });
}
