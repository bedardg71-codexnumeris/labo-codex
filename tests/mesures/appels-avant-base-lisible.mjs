// MESURE — quels appels à `db` partent AVANT que la base soit lisible (`db-ready`) ? (22 déc. 2026)
//
// Usage, depuis tests/ :   node mesures/appels-avant-base-lisible.mjs [racine d'un arbre]
//
// Ouvre un espace vide, puis recharge la page, et rend pour chaque passage les appels à db partis avant `db-ready`,
// regroupés par méthode, moment (pendant le chargement des scripts, ou après DOMContentLoaded : « +dcl ») et pile
// d'appel. Aujourd'hui : 0. Avec `defer` sur tous les scripts (essai du 22 déc., retiré) : 266.
// L'invariant est tenu par tests/integration/base-lisible-avant-les-modules-2026-12-22.spec.js.

import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
const racine = path.resolve(process.argv[2] || '..');
const executable = '/opt/pw-browsers/chromium';
const nav = await chromium.launch(fs.existsSync(executable) ? { executablePath: executable } : {});
const ctx = await nav.newContext(); const page = await ctx.newPage();
page.on('dialog', (d) => d.dismiss().catch(() => {}));
await page.addInitScript(() => {
    window.__avant = [];
    let interne;
    const brancher = (db) => {
        ['getSync', 'setSync', 'get', 'set', 'removeSync', 'remove', 'modifier', 'keys'].forEach((m) => {
            const vrai = db[m]; if (typeof vrai !== 'function') return;
            db[m] = function (...a) {
                if (window.dbReady !== true) {
                    const pile = (new Error().stack || '').split('\n').slice(2, 7).map((l) => (l.match(/js\/[\w./-]+\.js[^:]*:\d+/) || [''])[0].replace(/\?v=[^:]*/, '')).filter(Boolean);
                    window.__avant.push({ m, cle: String(a[0]).slice(0, 60), phase: document.readyState + (window.__dcl ? '+dcl' : ''), pile: pile.filter((p) => !p.startsWith('js/db.js')).slice(0, 3).join(' < ') });
                }
                return vrai.apply(this, a);
            };
        });
    };
    Object.defineProperty(window, 'db', { configurable: true, get: () => interne, set: (v) => { interne = v; if (v) brancher(v); } });
    document.addEventListener('DOMContentLoaded', () => { window.__dcl = true; }, true);
});
for (const passe of ['vide', 'rechargé']) {
    if (passe === 'vide') await page.goto('file://' + path.join(racine, 'index.html')); else await page.reload();
    await page.waitForFunction(() => window.dbReady === true && window.db?.getSync?.('migration_pratiqueId_to_configurable_id_done', false) === true);
    const a = await page.evaluate(() => window.__avant);
    process.stdout.write('## ' + passe + ' : ' + a.length + ' appels avant db-ready\n');
    const par = {};
    a.forEach((x) => { const k = x.m + ' | ' + x.phase + ' | ' + x.pile; (par[k] = par[k] || new Set()).add(x.cle); });
    Object.entries(par).forEach(([k, v]) => process.stdout.write('   ' + k + ' → ' + [...v].slice(0, 6).join(', ') + '\n'));
}
await nav.close();
