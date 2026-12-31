// SONDE JETABLE : ajoute un journal à deux essais, dans l'arbre jetable seulement. node poser.mjs <tests/integration>
import fs from 'node:fs';
const d = process.argv[2];
const JOURNAL = `
const DITS = []; test.beforeEach(async ({ page }) => { DITS.length = 0; page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) DITS.push(m.text().slice(0, 300)); }); await page.addInitScript(() => {
    const J = window.__J = []; const t = () => Math.round(performance.now());
    const pile = () => (new Error().stack || '').split('\\n').slice(2, 7).map((l) => l.replace(/file:.*\\/js\\//, '').slice(0, 90)).join(' < ');
    const noter = (q, x) => { J.push([t(), q, x]); if (J.length > 400) J.shift(); };
    const y = () => Math.round(window.scrollY);
    for (const n of ['scrollTo', 'scrollBy']) { const v = window[n]; window[n] = function (...a) { const y0 = y(); const r = v.apply(this, a); noter(n, [y0, y(), JSON.stringify(a), pile()]); return r; }; }
    const siv = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (...a) { const y0 = y(); const r = siv.apply(this, a); noter('scrollIntoView', [this.id || this.className, y0, y(), pile()]); return r; };
    const f = HTMLElement.prototype.focus; HTMLElement.prototype.focus = function (...a) { const y0 = y(); const r = f.apply(this, a); noter('focus', [this.id || this.className, y0, y(), pile()]); return r; };
    window.addEventListener('scroll', () => noter('scroll', y()), true);
    window.addEventListener('click', (e) => noter('click', (e.target.textContent || '').trim().slice(0, 40)), true);
    const p = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    Object.defineProperty(HTMLInputElement.prototype, 'value', { ...p, set(v) { if (/^eval_pts_/.test(this.id)) noter('valeur', [this.id.slice(-6), this.value, v, pile()]); p.set.call(this, v); } });
    const h = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    Object.defineProperty(Element.prototype, 'innerHTML', { ...h, set(v) { if (this.id === 'listeCriteresGrille1') noter('dessin', [String(v).length, pile()]); h.set.call(this, v); } });
    window.addEventListener('input', (e) => { if (/^eval_pts_/.test(e.target.id || '')) noter('input', [e.target.id.slice(-6), e.target.value]); }, true);
}); });
test.afterEach(async ({ page }, info) => {
    const j = await page.evaluate(() => (window.__J || []).slice(-140)).catch(() => []);
    console.log('JOURNAL ' + info.status + ' ' + info.repeatEachIndex + ' ' + info.title.slice(0, 60)); j.forEach((x) => console.log('J ' + JSON.stringify(x))); DITS.slice(-15).forEach((x) => console.log('C ' + x));
    console.log('F ' + JSON.stringify(await page.evaluate(() => ({ file: (typeof travauxImport !== 'undefined' ? travauxImport.obtenirFileDAttente() : []).map((f) => [f.pipelineStatut, f.etudiantDA, f.productionId, f.erreur || '', f.nomFichier]), tous: typeof travauxStockage !== 'undefined' ? travauxStockage.obtenirFichiersTravaux().map((f) => [f.groupeCoursId, f.productionId]) : null, gc: (window.db && db.getSync('groupeCoursActif', null) || {}).id, avis: [...document.querySelectorAll('.notifications-pile > *')].map((n) => n.textContent.trim().slice(0, 200)) })).catch((e) => String(e))));
    console.log('FINJ');
});
`;
for (const f of ['nous-faisons-evaluer-2026-11-20.spec.js', 'ortho-parcours-ouvrir-ton-service.spec.js', 'evaluation-lot-2026-11-27.spec.js']) {
    const p = d + '/' + f; let s = fs.readFileSync(p, 'utf8'); if (s.includes('__J')) continue;
    const m = [...s.matchAll(/^import .*;$/gm)].pop(); const k = m.index + m[0].length;
    fs.writeFileSync(p, s.slice(0, k) + '\n' + JOURNAL + s.slice(k));
}
