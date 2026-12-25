// MESURE — le temps d'un rechargement, la démo ouverte (1.294, lots A et B ; 24 déc. 2026).
//
// Usage, depuis tests/ :   node mesures/rechargement-en-demo.mjs [racine d'un arbre] [frein] [passages]
//   racine   : un arbre du dépôt (défaut : celui-ci). Un autre arbre (git worktree) compare avant et après.
//   frein    : ralentissement du processeur (défaut 4). passages : rechargements mesurés (défaut 5).
//
// Pendant de demarrage-machine-lente.mjs, qui part d'un espace vide : ici la démo (données fictives fournies) est
// ouverte, puis la page est rechargée. « Prêt » = données lisibles, démarrage terminé et dernier drapeau de
// migration posé. Le script rend chaque temps, la médiane et la durée des tâches longues (plus de 50 ms) du
// rechargement. Chromium seulement (frein du processeur). Rien n'est écrit hors de l'espace du navigateur.

import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(process.argv[2] || '..');
const frein = Number(process.argv[3] || 4);
const passages = Number(process.argv[4] || 5);
const DERNIER_DRAPEAU = 'migration_pratiqueId_to_configurable_id_done';
const executable = '/opt/pw-browsers/chromium';
const mediane = (t) => [...t].sort((a, b) => a - b)[Math.floor(t.length / 2)];

const navigateur = await chromium.launch(fs.existsSync(executable) ? { executablePath: executable } : {});
const contexte = await navigateur.newContext({ viewport: { width: 1180, height: 820 } });
const page = await contexte.newPage();
const erreurs = [];
page.on('pageerror', (e) => erreurs.push(String(e)));
page.on('dialog', (d) => d.accept().catch(() => {}));
await page.addInitScript(() => {
    window.__longues = 0;
    try {
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__longues += e.duration; })
            .observe({ type: 'longtask', buffered: true });
    } catch (e) { /* sans tâches longues, le temps reste mesuré */ }
});
const pret = () => page.waitForFunction(
    (drapeau) => window.dbReady === true && window.demarrageTermine === true && window.db?.getSync?.(drapeau, false) === true,
    DERNIER_DRAPEAU,
    { timeout: 120000, polling: 50 }
);
await page.goto('file://' + path.join(racine, 'index.html'));
await pret();
await page.evaluate(() => window.activerModeDemo());
await page.waitForTimeout(4000);
await page.reload();
await pret();
const cdp = await contexte.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: frein });

const temps = [];
const longues = [];
for (let i = 0; i < passages; i++) {
    const depart = Date.now();
    await page.reload({ waitUntil: 'commit' });
    await pret();
    temps.push(Date.now() - depart);
    await page.waitForTimeout(500);
    longues.push(Math.round(await page.evaluate(() => window.__longues)));
}
await navigateur.close();
process.stdout.write(JSON.stringify({
    racine, frein, tempsMs: temps, medianeMs: mediane(temps),
    tachesLonguesMs: longues, tachesLonguesMediane: mediane(longues), erreursDePage: erreurs,
}, null, 2) + '\n');
