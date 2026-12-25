// MESURE — ce que coûte chaque initialisation du démarrage (1.294, lot B, #470 ; 24 déc. 2026).
//
// Usage, depuis tests/ :   node mesures/initialisations-au-demarrage.mjs [racine d'un arbre] [frein] [passages]
//   racine   : un arbre du dépôt (défaut : celui-ci). Un autre arbre (git worktree) compare avant et après.
//   frein    : ralentissement du processeur (défaut 4).
//   passages : nombre de rechargements mesurés par état (défaut 5) ; le script rend la médiane.
//
// Deux états : l'espace vide, puis la démo (données fictives fournies). Pour chaque fonction globale `initialiser…`
// appelée pendant le démarrage : son temps propre (les appels imbriqués sont comptés à part), les caractères de HTML
// et les éléments qu'elle ajoute au document. Les étapes asynchrones ne sont comptées que jusqu'à leur premier
// `await`. Chromium seulement (frein du processeur). Lecture seule : rien n'est écrit hors de l'espace du navigateur.

import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(process.argv[2] || '..');
const frein = Number(process.argv[3] || 4);
const passages = Number(process.argv[4] || 5);
const executable = '/opt/pw-browsers/chromium';
const DERNIER_DRAPEAU = 'migration_pratiqueId_to_configurable_id_done';

const temoins = () => {
    const M = window.__init = { appels: [], debut: null, fin: null };
    const pile = [];
    const taille = () => ({ html: document.body.innerHTML.length, elements: document.body.getElementsByTagName('*').length });
    // Posé avant les modules : reçoit DOMContentLoaded avant eux, quand leurs fonctions globales existent déjà.
    document.addEventListener('DOMContentLoaded', () => {
        M.debut = performance.now();
        for (const nom of Object.getOwnPropertyNames(window)) {
            if (!/^initialiser[A-Z]/.test(nom)) continue;
            const vraie = window[nom];
            if (typeof vraie !== 'function') continue;
            window[nom] = function (...a) {
                if (window.demarrageTermine === true) return vraie.apply(this, a);
                const avant = taille();
                const fiche = { nom, ms: 0, enfants: 0 };
                pile.push(fiche);
                const t0 = performance.now();
                try { return vraie.apply(this, a); } finally {
                    const duree = performance.now() - t0;
                    pile.pop();
                    if (pile.length) pile[pile.length - 1].enfants += duree;
                    const apres = taille();
                    fiche.ms = duree - fiche.enfants;
                    fiche.html = apres.html - avant.html;
                    fiche.elements = apres.elements - avant.elements;
                    fiche.dans = pile.length ? pile[pile.length - 1].nom : null;
                    M.appels.push(fiche);
                }
            };
        }
    });
    let v;
    Object.defineProperty(window, 'demarrageTermine', { configurable: true, get: () => v, set: (x) => { v = x; if (x === true && M.fin === null && M.debut !== null) M.fin = performance.now(); } });
};

const navigateur = await chromium.launch(fs.existsSync(executable) ? { executablePath: executable } : {});
const contexte = await navigateur.newContext({ viewport: { width: 1180, height: 820 } });
const page = await contexte.newPage();
page.on('dialog', (d) => d.accept().catch(() => {}));
const cdp = await contexte.newCDPSession(page);
await page.addInitScript(temoins);
const pret = () => page.waitForFunction(
    (drapeau) => window.dbReady === true && window.demarrageTermine === true && window.db?.getSync?.(drapeau, false) === true,
    DERNIER_DRAPEAU, { timeout: 180000, polling: 100 });
const mediane = (t) => { t = t.slice().sort((a, b) => a - b); return t[t.length >> 1]; };

async function mesurer(etat) {
    const releves = [];
    for (let i = 0; i < passages; i++) {
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: frein });
        await page.reload({ waitUntil: 'commit' });
        await pret();
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        releves.push(await page.evaluate(() => ({ ...window.__init, corps: document.body.innerHTML.length })));
    }
    const noms = [...new Set(releves.flatMap((r) => r.appels.map((a) => a.nom)))];
    const lignes = noms.map((nom) => {
        const par = releves.map((r) => r.appels.filter((a) => a.nom === nom));
        return {
            nom,
            appels: par[0].length,
            ms: mediane(par.map((l) => l.reduce((s, a) => s + a.ms, 0))),
            html: mediane(par.map((l) => l.reduce((s, a) => s + a.html, 0))),
            elements: mediane(par.map((l) => l.reduce((s, a) => s + a.elements, 0)))
        };
    }).sort((a, b) => b.ms - a.ms);
    const total = mediane(releves.map((r) => r.fin - r.debut));
    console.log(`\n=== ${etat} · frein ×${frein} · ${passages} rechargements · du DOMContentLoaded des modules à la fin du démarrage : ${Math.round(total)} ms · corps : ${releves[0].corps} car.`);
    console.log('ms propres | HTML ajouté (car.) | éléments | appels | fonction');
    for (const l of lignes) console.log(`${String(Math.round(l.ms)).padStart(6)} | ${String(l.html).padStart(8)} | ${String(l.elements).padStart(6)} | ${l.appels} | ${l.nom}`);
    console.log(`${String(Math.round(lignes.reduce((s, l) => s + l.ms, 0))).padStart(6)} | ${String(lignes.reduce((s, l) => s + l.html, 0)).padStart(8)} | ${String(lignes.reduce((s, l) => s + l.elements, 0)).padStart(6)} | TOTAL des initialisations`);
    return { etat, total, lignes };
}

await page.goto('file://' + path.join(racine, 'index.html'), { waitUntil: 'commit' });
await pret();
const resultats = [await mesurer('espace vide')];
await page.evaluate(() => window.activerModeDemo());
await page.waitForFunction(() => document.body.classList.contains('mode-demo') || window.db.getSync('modeDemo', false) === true || window.db.getSync('modeApplication', '') === 'demo', null, { timeout: 120000 }).catch(() => {});
await page.waitForTimeout(3000);
resultats.push(await mesurer('démo'));
if (process.argv[5]) fs.writeFileSync(process.argv[5], JSON.stringify(resultats, null, 1));
await navigateur.close();
