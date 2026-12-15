import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #1239 (14 déc. 2026) — l'en-tête resserré au défilement. Décisions de Grégoire du 10 déc. (8 h 50) : `clip` à la place
// de `hidden` sur html et body ; en défilant, la bande du haut passe à 52 px (44 sur iPhone), logo réduit, lucioles
// retirées ; sur ordinateur, onglets ET bande du groupe collés (156 px) ; sur iPhone, les onglets seuls (88 px).
// Mesuré sous Chromium le 14 déc. ; à juger sous Safari (Mac) avant la fusion.

async function ouvrirDemo(page, largeur, hauteur) {
    page.on('dialog', async (d) => { await d.accept(); });
    await page.setViewportSize({ width: largeur, height: hauteur });
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && typeof window.activerModeDemo === 'function', null, { timeout: 20000 });
    await page.evaluate(async () => { await window.activerModeDemo(); });
    await page.waitForFunction(() => window.trimestreActif === 'demo', null, { timeout: 20000 });
    await page.evaluate(() => window.naviguerVers('suivi', 'groupe'));
    await page.waitForFunction(() => document.querySelector('#section-suivi.active') !== null, null, { timeout: 20000 });
}

const mesures = (page) => page.evaluate(() => {
    const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { haut: Math.round(b.top), h: Math.round(b.height) }; };
    return {
        compacte: document.body.classList.contains('entete-compacte'),
        entete: r('header.entete'), rangee: r('.entete-rangee-sections'), bande: r('.bande-groupe'), logo: r('.entete-logo img'),
        lucioles: getComputedStyle(document.getElementById('bulles-container')).display,
        colle: getComputedStyle(document.documentElement).getPropertyValue('--entete-colle').trim()
    };
});

/** Fait défiler, puis attend que la bande ait décidé. Un `scrollTo` est un défilement de la page elle-même : la bande
 *  attend qu'il soit fini (150 ms sans défilement, 1.275.0). La navigation recharge le panneau 100 ms après l'ouverture
 *  et peut remettre la page en haut : on redéfile tant qu'on n'y est pas. */
async function defiler(page, y) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
    await page.waitForFunction((v) => {
        if (Math.abs(window.scrollY - v) > 1) window.scrollTo(0, v);
        return Math.abs(window.scrollY - v) <= 1 && !window.EnteteCompacte.enAttente();
    }, y, { timeout: 5000 });
}

test('ordinateur (1440) : en haut, 84 px ; défilée, 52 px, logo de 36, onglets et groupe collés dessous (156 px)', async ({ page }) => {
    await ouvrirDemo(page, 1440, 900);
    const haut = await mesures(page);
    expect(haut.compacte).toBe(false);
    expect(haut.entete.h).toBe(84);

    await defiler(page, 600);
    const m = await mesures(page);
    expect(m.compacte).toBe(true);
    expect(m.entete).toEqual({ haut: 0, h: 52 });
    expect(m.logo.h).toBe(36);
    expect(m.lucioles, 'les lucioles se retirent').toBe('none');
    expect(m.rangee.haut, 'les onglets collent sous la bande').toBe(52);
    expect(m.bande.haut, 'la bande du groupe colle sous les onglets').toBe(52 + m.rangee.h);
    expect(m.colle).toBe(`${52 + m.rangee.h + m.bande.h}px`);

    await defiler(page, 0);
    expect((await mesures(page)).compacte, 'revenue en haut, la bande se rouvre').toBe(false);
});

test('iPhone (390) : défilée, 44 px, logo de 30 ; les onglets seuls collent, la bande du groupe défile (88 px)', async ({ page }) => {
    await ouvrirDemo(page, 390, 844);
    await defiler(page, 600);
    const m = await mesures(page);
    expect(m.compacte).toBe(true);
    expect(m.entete).toEqual({ haut: 0, h: 44 });
    expect(m.logo.h).toBe(30);
    expect(m.rangee.haut, 'les onglets collent sous la bande').toBe(44);
    expect(m.bande.haut + m.bande.h, 'la bande du groupe est partie avec la page').toBeLessThanOrEqual(0);
    expect(m.colle).toBe('88px');
});

test('le resserrement ne fait pas sauter la page : ce qui est à l\'écran reste où il est', async ({ page }) => {
    await ouvrirDemo(page, 1440, 900);
    // Juste sous le seuil, puis juste au-dessus : le contenu n'a bougé que du défilement.
    await defiler(page, 110);
    const repere = () => page.evaluate(() => Math.round(document.querySelector('.conteneur').getBoundingClientRect().top + window.scrollY));
    const avant = await repere();
    expect((await mesures(page)).compacte).toBe(false);
    await defiler(page, 130);
    expect((await mesures(page)).compacte).toBe(true);
    expect(await repere()).toBe(avant);
    // Et la bande ne bat pas entre les deux seuils (120 pour resserrer, 40 pour rouvrir).
    await defiler(page, 80);
    expect((await mesures(page)).compacte).toBe(true);
});

test('html et body rognent par `clip` : la page reste le conteneur de défilement de la bande', async ({ page }) => {
    await ouvrirDemo(page, 1440, 900);
    const o = await page.evaluate(() => ({ html: getComputedStyle(document.documentElement).overflowX, body: getComputedStyle(document.body).overflowX, bodyY: getComputedStyle(document.body).overflowY }));
    expect(o).toEqual({ html: 'clip', body: 'clip', bodyY: 'visible' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'aucun défilement de côté').toBeLessThanOrEqual(0);
});

// Verdict de la 1.275.0 (WebKit) : un clic sur une étape d'une chaîne fait défiler la page en douceur
// (`scrollIntoView({ behavior: 'smooth' })`) ; la bande qui se resserrait en route arrêtait ce défilement à 180-260 px.
// Elle attend maintenant qu'il soit fini. Le défilement va jusqu'à sa cible, puis la bande se resserre.
test('un défilement en douceur de la page elle-même va jusqu’à sa cible, et la bande se resserre à l’arrivée', async ({ page }) => {
    await ouvrirDemo(page, 1440, 900);
    const hauteurPage = await page.evaluate(() => document.documentElement.scrollHeight);
    test.skip(hauteurPage < 2400, 'page trop courte pour un long défilement');
    await page.evaluate(() => {
        const cible = document.createElement('div');
        cible.id = 'cible-defilement-1239';
        cible.style.cssText = 'position:absolute;left:0;width:10px;height:10px;top:' + (document.documentElement.scrollHeight - 600) + 'px';
        document.body.appendChild(cible);
        cible.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    await expect.poll(() => page.evaluate(() => {
        const r = document.getElementById('cible-defilement-1239').getBoundingClientRect();
        return r.top >= 0 && r.bottom <= window.innerHeight;
    }), { timeout: 5000 }).toBe(true);
    await expect.poll(() => page.evaluate(() => document.body.classList.contains('entete-compacte')), { timeout: 2000 }).toBe(true);
});
