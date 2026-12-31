// SONDE JETABLE (#1344) : « Créer le cours », formulaire complet, reste parfois sans effet. À copier dans tests/integration/ pour la jouer.
// Variante A : comme le banc (page.click aussitôt). Variante B : une personne, 1 s plus tard, appui de 100 ms.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { ouvrirEspaceVide, saisir } from './harness/classe-de-banc.js';
import { ouvrirBloc } from './harness/deux-temps-de-banc.js';
const SORTIE = process.env.SONDE_SORTIE;
for (const [largeur, hauteur] of [[1180, 820], [820, 1180]]) for (const variante of ['A', 'B']) {
    test(`sonde 1344 ${variante} ${largeur}`, async ({ page }, info) => {
        test.setTimeout(90000);
        const console_ = [];
        page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console_.push(m.text().slice(0, 200)); });
        page.on('pageerror', (e) => console_.push('PAGEERROR ' + e.message));
        await ouvrirEspaceVide(page, largeur, { hauteur });
        await ouvrirBloc(page, 'accordeon-gestion-trimestres', null);
        await page.selectOption('#v2-sessionTrimestre', 'automne');
        await saisir(page, '#v2-anneeTrimestre', '2026');
        await saisir(page, '#v2-debutTrimestre', '2026-08-24');
        await saisir(page, '#v2-finCours', '2026-12-11');
        await saisir(page, '#v2-finTrimestre', '2026-12-21');
        await page.click('#v2-btnCreerTrimestre');
        await expect.poll(() => page.evaluate(() => db.getSync('trimestreActif', null))).toBe('a2026');
        await page.evaluate(() => {
            const t0 = performance.now(), J = window.__s = { evs: [], images: [] };
            const t = () => Math.round((performance.now() - t0) * 10) / 10;
            const nom = (e) => (e && e.tagName ? e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') : String(e && e.nodeName));
            const cadre = () => { const b = document.getElementById('v2-btnCreerCours'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
            ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'pointercancel', 'click', 'change', 'focusin', 'focusout'].forEach((n) => window.addEventListener(n, (ev) => J.evs.push([t(), ev.type, nom(ev.target), ev.clientX || 0, ev.clientY || 0, cadre()]), true));
            const suivre = (o, cle, etiquette) => {
                const f = o && o[cle];
                if (typeof f !== 'function') { J.evs.push([t(), 'PAS SUIVI', etiquette]); return; }
                o[cle] = function (...a) {
                    J.evs.push([t(), 'APPEL', etiquette]);
                    let r; try { r = f.apply(this, a); } catch (e) { J.evs.push([t(), 'JETTE', etiquette, e.message]); throw e; }
                    if (r && r.then) r.then((v) => J.evs.push([t(), 'RENDU', etiquette, String(v && v.id ? 'objet' : v)]), (e) => J.evs.push([t(), 'REJET', etiquette, String(e && e.message)]));
                    return r;
                };
            };
            suivre(window, 'sauvegarderCoursV2', 'sauvegarderCoursV2');
            suivre(window, 'initialiserModuleTrimestre', 'initialiserModuleTrimestre');
            suivre(window, 'chargerDropdownCoursV2', 'chargerDropdownCoursV2');
            suivre(window.CoursEntite, 'chercherDoublonCode', 'chercherDoublonCode');
            suivre(window.CoursEntite, 'creer', 'creer');
            let avant = '';
            (function image() {
                const v = [cadre(), Math.round(scrollY), document.documentElement.scrollHeight], s = JSON.stringify(v);
                if (s !== avant) { avant = s; J.images.push([t(), ...v]); }
                requestAnimationFrame(image);
            })();
        });
        await ouvrirBloc(page, 'accordeon-cours', 'nouveauCoursV2');
        await saisir(page, '#v2-codeCours', '601-101-MQ');
        await saisir(page, '#v2-nomCours', 'Écriture et littérature');
        await page.selectOption('#v2-disciplineCours', '601 Français (langue et littérature)');
        await saisir(page, '#v2-ponderation', '2-2-3');
        if (variante === 'A') await page.click('#v2-btnCreerCours');
        else {
            await page.locator('#v2-btnCreerCours').scrollIntoViewIfNeeded();
            await page.waitForTimeout(1000);
            const b = await page.locator('#v2-btnCreerCours').boundingBox();
            await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(100); await page.mouse.up();
        }
        const cree = await expect.poll(() => page.evaluate(() => (db.getSync('cours', []) || []).length), { timeout: 5000 }).toBe(1).then(() => true, () => false);
        const vu = await page.evaluate(() => window.__s);
        if (SORTIE) fs.appendFileSync(SORTIE, JSON.stringify({ variante, largeur, passage: info.repeatEachIndex, cree, console: console_, ...vu }) + '\n');
        expect(cree, 'le cours est créé').toBe(true);
    });
}
