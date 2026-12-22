import { test, expect } from '@playwright/test';
import { indexHtml } from './harness/classe-de-banc.js';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// LA BASE EST LISIBLE AVANT QUE LES MODULES NE LA LISENT (22 déc. 2026)
// =======================================================================
//
// Un invariant que rien n'écrivait, trouvé en essayant `defer` sur les scripts d'index.html (machines modestes,
// piste A) : `js/db.js` ouvre la base dès son chargement et `db-ready` part ~90 ms plus tard, bien avant que les
// 280 scripts suivants aient fini de se charger (DOMContentLoaded à ~750 ms). Toute l'application compte là-dessus :
// des modules lisent la base pendant leur chargement, d'autres lisent ET écrivent à DOMContentLoaded (gabarits,
// migrations de main.js, échelles et grilles de départ), sans attendre `db-ready`.
//
// Mesuré le 22 déc. (Chromium) : aujourd'hui, AUCUN appel à `db` ne part avant `db-ready`. Avec `defer` sur tous les
// scripts, 266 partent avant, parce que les scripts différés s'enchaînent sans laisser la base répondre. Reproduit :
// au rechargement, `gabarits-utils.js` lisait une bibliothèque de grilles vide et la remplaçait par ses trois gabarits
// (dupliquer-copie-profonde-1298-cache.spec.js, rouge une fois sur deux). `defer` a donc été retiré du lot.
//
// Ce banc tient l'invariant : qui changera la façon de charger les scripts (defer, fichier unique, chargeur) le
// verra rougir tant que les modules ne sont pas retenus jusqu'à `db-ready`. Il nomme les appels, clé et fichier.
// Mesure hors banc : tests/mesures/appels-avant-base-lisible.mjs.
//
// BREAK-TEST (22 déc. 2026) : sur l'arbre où tous les scripts portaient `defer` (commit 4a0b880), les deux passages
// sont ROUGES (plus de 200 appels nommés).

async function surveillerLaBase(page) {
    await page.addInitScript(() => {
        window.__avantLaBase = [];
        let interne;
        const brancher = (db) => {
            ['getSync', 'setSync', 'get', 'set', 'removeSync', 'remove', 'modifier', 'keys'].forEach((m) => {
                const vrai = db[m];
                if (typeof vrai !== 'function') return;
                db[m] = function (...a) {
                    if (window.dbReady !== true) {
                        const pile = (new Error().stack || '').split('\n').slice(2, 8)
                            .map((l) => (l.match(/js\/[\w./-]+\.js[^:]*:\d+/) || [''])[0].replace(/\?v=[^:]*/, ''))
                            .filter((p) => p && !p.startsWith('js/db.js'));
                        window.__avantLaBase.push(m + '(' + String(a[0]).slice(0, 60) + ') ← ' + (pile[0] || 'js/db.js'));
                    }
                    return vrai.apply(this, a);
                };
            });
        };
        Object.defineProperty(window, 'db', { configurable: true, get: () => interne, set: (v) => { interne = v; if (v) brancher(v); } });
    });
}

test('aucun module ne lit ni n’écrit la base avant db-ready : espace vide, puis page rechargée', async ({ page }) => {
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await surveillerLaBase(page);

    await page.goto(indexHtml);
    await attendreApplication(page);
    // Contre-épreuve du banc lui-même : la surveillance est branchée (un appel d'après db-ready passe bien par elle).
    expect(await page.evaluate(() => { window.dbReady = false; window.db.getSync('__banc_temoin', null); window.dbReady = true; return window.__avantLaBase.splice(0); }))
        .toEqual(['getSync(__banc_temoin) ← js/db.js']);
    expect(await page.evaluate(() => window.__avantLaBase), 'espace vide').toEqual([]);

    await page.reload();
    await attendreApplication(page);
    expect(await page.evaluate(() => window.__avantLaBase), 'page rechargée, des données en base').toEqual([]);
});
