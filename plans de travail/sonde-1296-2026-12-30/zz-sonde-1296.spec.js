// SONDE JETABLE (#1296), jamais validée : où tombe le toucher de « Compétence », et ce qui bouge autour.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { ouvrirPanneau, attendreEtape } from './harness/classe-de-banc.js';
import { leTroisiemeParcoursFait, dossierDesCaptures } from './harness/nous-faisons-evaluer-de-banc.js';
const SEL = '#planif-palette .planif-palette-btn[data-type="competence"]';
const SORTIE = process.env.SONDE_SORTIE;

async function preparer(page) {
    dossierDesCaptures('');
    await leTroisiemeParcoursFait(page, { cap: 'p3' });
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.evaluate(() => {
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
        const o = document.querySelector('#overlay-backup-reminder.actif');
        const b = o && [...o.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Plus tard');
        if (b) b.click();
    });
    await ouvrirPanneau(page);
    await page.evaluate((sel) => {
        const t0 = performance.now(), J = window.__sonde = { images: [], evs: [] };
        const nom = (e) => (e && e.tagName ? e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '') : String(e && e.nodeName));
        const cadre = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v * 10) / 10); };
        const noter = (ev) => J.evs.push({ t: Math.round(performance.now() - t0), ev: ev.type, cible: nom(ev.target), x: ev.clientX, y: ev.clientY, detail: ev.detail, prop: ev.propertyName, bouton: cadre(document.querySelector(sel)) });
        ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'pointercancel', 'click', 'dragstart', 'scroll', 'transitionrun', 'transitionend', 'animationend', 'resize', 'focusin'].forEach((n) => window.addEventListener(n, noter, true));
        let avant = '';
        (function image() {
            const e = document.querySelector('header, #entete, .entete');
            const v = { bouton: cadre(document.querySelector(sel)), palette: cadre(document.getElementById('planif-palette')), zone: cadre(document.getElementById('planif-zone-travail')), entete: cadre(e), bulle: cadre(document.getElementById('parcours-bulle')), y: Math.round(scrollY), haut: document.documentElement.scrollHeight };
            const s = JSON.stringify(v);
            if (s !== avant) { avant = s; J.images.push({ t: Math.round(performance.now() - t0), ...v }); }
            requestAnimationFrame(image);
        })();
    }, SEL);
    await page.locator('#panneau-assistance [data-parcours="monter"] .assistance-parcours-bouton').click();
    await attendreEtape(page, 1, 7, 'Ta compétence');
}
const milieu = (page) => page.evaluate((s) => { const b = document.querySelector(s).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, t: performance.now() }; }, SEL);

// A : comme l'essai, tout de suite. B : la touche posée (même place six images de suite). C : une personne, 1 s plus tard, appui de 100 ms.
for (const variante of ['A', 'B', 'C']) {
    test(`sonde ${variante}`, async ({ page }, info) => {
        test.setTimeout(180000);
        await preparer(page);
        if (variante === 'B') await page.evaluate((s) => new Promise((fin) => { let a = '', k = 0; (function tour() { const r = document.querySelector(s).getBoundingClientRect(), c = r.left + ',' + r.top; k = c === a ? k + 1 : 0; a = c; if (k >= 6) fin(); else requestAnimationFrame(tour); })(); }), SEL);
        if (variante === 'C') await page.waitForTimeout(1000);
        const p = await milieu(page);
        if (variante === 'C') { await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.waitForTimeout(100); await page.mouse.up(); } else await page.mouse.click(p.x, p.y);
        await page.waitForTimeout(1500);
        const vu = await page.evaluate(() => ({ ...window.__sonde, blocs: planificationCarte.etat.noeuds.size, focus: (document.activeElement || {}).className || '' }));
        fs.appendFileSync(SORTIE, JSON.stringify({ variante, passage: info.repeatEachIndex, vise: p, ...vu }) + '\n');
        expect(vu.blocs, 'le bloc est né').toBe(1);
    });
}
