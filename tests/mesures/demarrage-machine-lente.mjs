// MESURE — le temps de démarrage sur une machine lente (machines modestes, piste A, 22 déc. 2026).
//
// Usage, depuis tests/ :   node mesures/demarrage-machine-lente.mjs [racine d'un arbre] [frein] [passages]
//   racine   : un arbre du dépôt (défaut : celui-ci). Donner un autre arbre (git worktree) compare avant et après.
//   frein    : ralentissement du processeur (défaut 4, soit une machine quatre fois plus lente).
//   passages : nombre d'ouvertures (défaut 5) ; le script rend chaque temps et la médiane.
//
// « Prêt » = la condition de harness/attendre-application.js : données lisibles et dernier drapeau de migration posé.
// Chromium seulement : le frein du processeur passe par le protocole de Chromium (Emulation.setCPUThrottlingRate).
// Chaque passage part d'un espace vide (contexte neuf). Le script rend aussi le nombre de recalculs de styles.

import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(process.argv[2] || '..');
const frein = Number(process.argv[3] || 4);
const passages = Number(process.argv[4] || 5);
const DERNIER_DRAPEAU = 'migration_pratiqueId_to_configurable_id_done';
const executable = '/opt/pw-browsers/chromium';

const navigateur = await chromium.launch(fs.existsSync(executable) ? { executablePath: executable } : {});
const temps = [];
const recalculs = [];
const erreurs = [];
for (let i = 0; i < passages; i++) {
    const contexte = await navigateur.newContext();
    const page = await contexte.newPage();
    page.on('pageerror', (e) => erreurs.push(String(e)));
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    const cdp = await contexte.newCDPSession(page);
    await cdp.send('Performance.enable');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: frein });
    const depart = Date.now();
    await page.goto('file://' + path.join(racine, 'index.html'), { waitUntil: 'commit' });
    await page.waitForFunction(
        (drapeau) => window.dbReady === true && window.db?.getSync?.(drapeau, false) === true,
        DERNIER_DRAPEAU,
        { timeout: 120000, polling: 50 }
    );
    temps.push(Date.now() - depart);
    const { metrics } = await cdp.send('Performance.getMetrics');
    recalculs.push(metrics.find((m) => m.name === 'RecalcStyleCount')?.value ?? null);
    await contexte.close();
}
await navigateur.close();

const mediane = (t) => [...t].sort((a, b) => a - b)[Math.floor(t.length / 2)];
process.stdout.write(JSON.stringify({
    racine, frein, passages,
    pretMs: temps, pretMedianeMs: mediane(temps),
    recalculsDeStyles: recalculs, recalculsMediane: mediane(recalculs),
    erreursDePage: erreurs
}, null, 2) + '\n');
