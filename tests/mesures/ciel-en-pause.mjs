// MESURE — le ciel de l'en-tête se fige après une minute sans geste (machines modestes, QB2, 22 déc. 2026).
//
// Usage, depuis tests/ :   node mesures/ciel-en-pause.mjs [racine d'un arbre] [secondes]
// Dans la démo, sur le suivi du groupe (50 lucioles), en-tête visible, Chromium sans écran. Trois observations :
//   1. juste après le dernier geste : la boucle tourne ;
//   2. plus d'une minute après, sans rien toucher : attendu 0 appel à requestAnimationFrame, canevas inchangé ;
//   3. après un mouvement de souris : la boucle est repartie, et le canevas n'a pas été vidé au réveil.
// Dure environ 1 min 45.

import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(process.argv[2] || '..');
const secondes = Number(process.argv[3] || 10);
const DERNIER_DRAPEAU = 'migration_pratiqueId_to_configurable_id_done';
const executable = '/opt/pw-browsers/chromium';

const navigateur = await chromium.launch(fs.existsSync(executable) ? { executablePath: executable } : {});
const contexte = await navigateur.newContext({ viewport: { width: 1180, height: 820 } });
const page = await contexte.newPage();
page.on('dialog', (d) => d.dismiss().catch(() => {}));
await page.addInitScript(() => {
    window.__rAF = 0;
    const vrai = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => { window.__rAF++; return vrai(f); };
});
const cdp = await contexte.newCDPSession(page);
await cdp.send('Performance.enable');
const lire = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));

async function observer(scene) {
    await page.waitForTimeout(1500);   // laisser retomber ce que la scène vient de déclencher
    const avant = await lire();
    const rafAvant = await page.evaluate(() => window.__rAF);
    await page.waitForTimeout(secondes * 1000);
    const apres = await lire();
    const etat = await page.evaluate(() => {
        const proprietes = {};
        const animations = document.getAnimations().filter((a) => a.playState === 'running');
        animations.forEach((a) => {
            const cles = a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : [];
            const noms = new Set();
            cles.forEach((k) => Object.keys(k).forEach((n) => { if (!['offset', 'easing', 'composite', 'computedOffset'].includes(n)) noms.add(n); }));
            const cle = (a.animationName || a.transitionProperty || 'autre') + ' : ' + [...noms].sort().join(', ');
            proprietes[cle] = (proprietes[cle] || 0) + 1;
        });
        return { rAF: window.__rAF, animationsEnCours: animations.length, parAnimation: proprietes };
    });
    const ms = (n) => Math.round((apres[n] - avant[n]) * 1000);
    return {
        scene, secondes,
        appelsRAF: etat.rAF - rafAvant,
        animationsEnCours: etat.animationsEnCours,
        parAnimation: etat.parAnimation,
        calculMs: { taches: ms('TaskDuration'), styles: ms('RecalcStyleDuration'), miseEnPage: ms('LayoutDuration'), script: ms('ScriptDuration') },
        recalculsDeStyles: apres.RecalcStyleCount - avant.RecalcStyleCount
    };
}

const resultats = [];
const image = () => page.evaluate(() => { const c = document.querySelector('#bulles-container canvas, #bulles-container-nav canvas'); return c ? c.toDataURL() : ''; });
await page.goto('file://' + path.join(racine, 'index.html'));
await page.waitForFunction((d) => window.dbReady === true && window.db?.getSync?.(d, false) === true, DERNIER_DRAPEAU, { timeout: 60000 });
await page.click('#entete-menu-bouton');
await page.click('#menu-demo-explorer');
await page.waitForSelector('body.mode-demo', { timeout: 60000 });
await page.locator('#parcours-bulle').getByRole('button', { name: 'Explorer seul·e' }).click({ timeout: 30000 });
await page.waitForSelector('#section-suivi .barre-etudiant', { timeout: 30000 });
// Le dernier geste laisse la souris hors de toute cible d'aide : une cible survolée pulse (`tooltip-pulse`, couleur du
// contour) et fait produire une image à chaque rafraîchissement, ce qui masquerait l'effet mesuré.
for (const [x, y] of [[1176, 420], [4, 420], [600, 500], [600, 300]]) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(400);
    if (!(await page.locator('.tooltip-cible-active').count())) break;
}
const depart = Date.now();
resultats.push(await observer('juste après le dernier geste'));

await page.waitForTimeout(Math.max(0, 63000 - (Date.now() - depart)));
const figeeAvant = await image();
resultats.push(await observer('plus d’une minute sans geste'));
const figeeApres = await image();
resultats[1].canevasInchange = figeeAvant !== '' && figeeAvant === figeeApres;

await page.mouse.move(1170, 424);
await page.waitForTimeout(100);
const auReveil = await image();
resultats.push(await observer('après un mouvement de souris'));
resultats[2].canevasVideAuReveil = auReveil.length < figeeApres.length / 2;

await navigateur.close();
process.stdout.write(JSON.stringify({ racine, resultats }, null, 2) + '\n');
