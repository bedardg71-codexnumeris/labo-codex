// Session 9, nuit du 9 déc. 2026 : #1239, maquette de l'en-tête compacté au défilement. CSS posé dans la page au moment
// de la capture ; aucun fichier de l'application modifié. Fichier jetable.
import { test } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const OUT = process.env.OUT || '/tmp/n9/shots';
const CSS = `
html, body { overflow-x: clip; }
.entete-ligne1, .entete-logo img.logo-entete { transition: height .2s ease; }
body.maquette-compacte .entete-ligne1 { height: 52px; }
body.maquette-compacte .entete-logo img.logo-entete { height: 36px; }
body.maquette-compacte #bulles-container { display: none; }
body.maquette-compacte .entete-bas { position: sticky; top: 52px; }
@media (max-width: 779px) {
  body.maquette-compacte .entete-ligne1 { height: 44px; }
  body.maquette-compacte .entete-logo img.logo-entete { height: 30px; }
  body.maquette-compacte .entete-bas { top: 44px; }
}`;
function mesure() {
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; };
  const cs = getComputedStyle(document.querySelector('header.entete')); return { pos: cs.position, docH: document.documentElement.scrollHeight, bodyOv: getComputedStyle(document.body).overflow + '/' + getComputedStyle(document.documentElement).overflow, scrollY: Math.round(scrollY), bodyTop: document.body.scrollTop, entete: r('header.entete'), bas: r('.entete-bas') };
}
for (const [nom, w, h] of [['bureau', 1440, 900], ['iphone', 390, 844]]) {
  test(`1239 ${nom}`, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: w, height: h });
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && typeof window.activerModeDemo === 'function', null, { timeout: 60000 });
    await page.evaluate(() => window.activerModeDemo());
    await page.waitForFunction(() => window.trimestreActif === 'demo', null, { timeout: 60000 });
    await page.waitForTimeout(1200);
    await page.evaluate(() => window.naviguerVers('suivi', 'groupe'));
    await page.waitForTimeout(1200);
    const sc = await page.evaluate(() => [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map(e => e.tagName + '#' + e.id + '.' + e.className.toString().slice(0,40) + ' ' + e.scrollHeight + '/' + e.clientHeight).slice(0,6));
    console.warn('SCROLLERS', nom, JSON.stringify(sc), await page.evaluate(() => document.body.scrollHeight));
    const res = {};
    await page.screenshot({ path: `${OUT}/1239-${nom}-0-haut.png` });
    res.haut = await page.evaluate(mesure);
    await page.evaluate(() => window.scrollTo(0, 600)); await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/1239-${nom}-1-avant-defile.png` });
    res.avant = await page.evaluate(mesure);
    await page.addStyleTag({ content: CSS });
    await page.evaluate(() => window.scrollTo(0, 600)); await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/1239-${nom}-1b-bande-seule-collee.png` });
    res.clip = await page.evaluate(mesure);
    await page.evaluate(() => document.body.classList.add('maquette-compacte')); await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/1239-${nom}-2-apres-defile.png` });
    res.apres = await page.evaluate(mesure);
    console.warn('MESURE', nom, JSON.stringify(res));
  });
}
