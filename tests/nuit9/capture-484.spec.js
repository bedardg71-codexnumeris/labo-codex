// Session 9 de la nuit du 9 déc. 2026 : remesure de #484, sans code de l'application. Fichier jetable, jamais poussé.
import { test } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const OUT = process.env.OUT || '/tmp/n9/shots';
const T = 'a2026', GC = 'GC_N9';
for (const [w, h, nom] of [[1180, 820, 'ipad-paysage'], [1440, 900, 'ordinateur']]) {
  test(`484 ${nom}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && typeof window.ouvrirWizardV2 === 'function', null, { timeout: 30000 });
    await page.evaluate(({ T, GC }) => {
      window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre fictif', annee: 2026, session: 'A', actif: true }]);
      window.db.setSync('cours', [{ id: 'c1', codeCours: 'FRA101', titre: 'Cours fictif' }]);
      window.db.setSync(T + '_groupesCours', [{ id: GC, trimestreId: T, coursId: 'c1', groupeNum: '01', actif: true }]);
      window.trimestreActif = T; window.db.setSync('trimestreActif', T);
      window.db.setSync('groupeCoursActif', { id: GC, trimestreId: T });
    }, { T, GC });
    await page.evaluate(() => window.ouvrirWizardV2());
    await page.waitForSelector('#wizard-v2-titre');
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/484-1-premiere-fenetre-${nom}.png` });
    await page.locator('#modalWizardPratiqueV2 .wizard-v2-radio-card:has(input[value="decrire"])').click();
    await page.locator('#wizard-v2-btn-suivant').click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/484-2-decrire-ma-pratique-${nom}.png` });
  });
}
