import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// LOT « POINTS I » (2 déc. 2026) — UNE INFOBULLE S'OUVRE AU DOIGT.
//
// Vingt fiches « i » deviennent des infobulles : sur l'iPad, elles n'ont de sens que si le doigt les ouvre.
// Mesuré avant ce lot, à 820 px, écran tactile : un toucher bref n'ouvrait RIEN, seul l'appui long le faisait, et
// sur une étiquette de champ la bulle se refermait au relâchement.
//
// Ce banc tient le CHEMIN RÉEL (les vrais écouteurs de `js/accompagnement.js`, un vrai doigt) sur des repères posés
// dans la page : ce qu'on éprouve est le geste, pas le texte d'une infobulle en particulier.

test.use({ hasTouch: true, viewport: { width: 820, height: 1180 } });

async function ouvrir(page) {
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(() => {
        const hote = document.createElement('div');
        hote.id = 'essai-infobulle';
        hote.style.cssText = 'position: fixed; left: 40px; top: 300px; width: 700px; padding: 20px; background: #fff; z-index: 99999;';
        // `tdb-selecteur-indice` : n'importe quelle infobulle du catalogue ferait l'affaire, seul le geste compte.
        hote.innerHTML = '<h4 id="essai-titre" data-tooltip="tdb-selecteur-indice">Un titre</h4>'
            + '<label id="essai-etiquette" for="essai-champ" data-tooltip="tdb-selecteur-indice">Une étiquette</label> '
            + '<input id="essai-champ" type="text"> '
            + '<label id="essai-enveloppe" data-tooltip="tdb-selecteur-indice">Un menu : <select id="essai-menu"><option>a</option><option>b</option></select></label> '
            + '<button id="essai-bouton" type="button" data-tooltip="tdb-selecteur-indice">Un bouton</button>'
            + '<label id="essai-case" data-tooltip="tdb-selecteur-indice"><input id="essai-coche" type="checkbox"> Une case à cocher</label> '
            + '<input id="essai-radio" type="radio" name="essai"> <label id="essai-designe" for="essai-radio" data-tooltip="tdb-selecteur-indice">Un choix désigné</label>'
            + '<p id="essai-ailleurs">Ailleurs</p>';
        document.body.appendChild(hote);
        window.__clicsBouton = 0;
        window.__clicsRepere = 0;
        hote.addEventListener('click', (e) => { if (e.target.closest('[data-tooltip]:not(button)')) window.__clicsRepere++; });
        document.getElementById('essai-bouton').addEventListener('click', () => { window.__clicsBouton++; });
    });
}

const bulle = (page) => page.locator('#tooltip-bulle.tooltip-visible');

/** La page a été repeinte deux fois : ce que le toucher devait déclencher l'a été. */
async function deuxImages(page) {
    await page.evaluate(() => new Promise((fin) => requestAnimationFrame(() => requestAnimationFrame(fin))));
}

test('un toucher bref sur un repère de texte ouvre son infobulle, qui tient jusqu\'au toucher ailleurs', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#essai-titre').tap();
    await expect(bulle(page)).toBeVisible();
    await deuxImages(page);   // elle TIENT
    await expect(bulle(page)).toBeVisible();

    await page.locator('#essai-ailleurs').tap();
    await expect(bulle(page)).toHaveCount(0);
});

// RETOUCHE DU 3 DÉC. 2026 (essai de Grégoire sur l'iPad) : le toucher d'un repère ouvre la bulle et RIEN d'autre.
// Vu sur l'iPad : le focus passait au champ, le menu voisin s'ouvrait, le mot touché prenait un contour bleu, et la page
// qui défilait refermait la bulle. Les quatre essais qui suivent tiennent chacun de ces points ; la page est celle d'un
// espace neuf, hors de la démo, et le champ est modifiable.
test('l\'étiquette d\'un champ modifiable : la bulle s\'ouvre, le champ ne prend pas le focus, la page ne bouge pas, aucun contour', async ({ page }) => {
    await ouvrir(page);
    const avant = await page.evaluate(() => window.scrollY);
    await page.locator('#essai-etiquette').tap();
    await expect(bulle(page)).toBeVisible();
    await page.evaluate(() => new Promise((fin) => requestAnimationFrame(() => requestAnimationFrame(fin))));
    await expect(page.locator('#essai-champ')).not.toBeFocused();
    expect(await page.evaluate(() => window.__clicsRepere), 'aucun clic fabriqué par le toucher').toBe(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(avant);
    await expect(page.locator('.tooltip-cible-active')).toHaveCount(0);
    expect(await page.evaluate(() => String(window.getSelection()))).toBe('');
    await expect(bulle(page)).toBeVisible();

    // Le champ reste modifiable : le toucher lui-même lui donne le focus, et referme la bulle.
    await page.locator('#essai-champ').tap();
    await expect(page.locator('#essai-champ')).toBeFocused();
    await expect(bulle(page)).toHaveCount(0);
    await page.keyboard.type('2-2-3');
    await expect(page.locator('#essai-champ')).toHaveValue('2-2-3');
});

test('l\'étiquette qui enveloppe un menu : toucher ses mots ouvre la bulle sans ouvrir le menu ; toucher le menu reste son geste', async ({ page }) => {
    await ouvrir(page);
    const mots = await page.locator('#essai-enveloppe').boundingBox();
    await page.touchscreen.tap(mots.x + 8, mots.y + mots.height / 2);
    await expect(bulle(page)).toBeVisible();
    await expect(page.locator('#essai-menu')).not.toBeFocused();

    await page.locator('#essai-menu').tap();
    await expect(page.locator('#essai-menu')).toBeFocused();
    await expect(bulle(page)).toHaveCount(0);
});

test('à la souris, l\'étiquette garde son comportement : un clic donne le focus à son champ', async ({ browser }) => {
    const contexte = await browser.newContext({ hasTouch: false, viewport: { width: 1180, height: 820 } });
    const page = await contexte.newPage();
    await ouvrir(page);
    await page.locator('#essai-etiquette').click();
    await expect(page.locator('#essai-champ')).toBeFocused();
    await contexte.close();
});

test('la page défile sous une bulle ouverte au doigt : la bulle suit son repère au lieu de se fermer', async ({ page }) => {
    await ouvrir(page);
    await page.evaluate(() => {
        const hote = document.getElementById('essai-infobulle');
        hote.style.position = 'absolute';
        document.body.style.minHeight = '4000px';
    });
    await page.locator('#essai-titre').tap();
    await expect(bulle(page)).toBeVisible();
    const haut = () => page.evaluate(() => Math.round(document.getElementById('tooltip-bulle').getBoundingClientRect().top - document.getElementById('essai-titre').getBoundingClientRect().top));
    const ecart = await haut();
    // Le défilement arrive APRÈS la demi-seconde où l'ancien code l'ignorait : c'est là qu'il refermait la bulle
    // (break-test du 4 déc. : sans cette attente, l'essai passait aussi sur le code d'avant).
    const depart = await page.evaluate(() => performance.now());
    await page.waitForFunction((t) => performance.now() - t > 800, depart);
    await page.evaluate(() => new Promise((fin) => { window.addEventListener('scroll', () => requestAnimationFrame(() => requestAnimationFrame(fin)), { once: true }); window.scrollTo(0, 120); }));
    await expect(bulle(page)).toBeVisible();
    expect(Math.abs((await haut()) - ecart), 'la bulle garde sa place par rapport au repère, à l\'arrondi près').toBeLessThanOrEqual(3);
});

test('retoucher le même repère referme l\'infobulle', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#essai-titre').tap();
    await expect(bulle(page)).toBeVisible();
    await deuxImages(page);
    await page.locator('#essai-titre').tap();
    await expect(bulle(page)).toHaveCount(0);
});

test('un bouton garde son geste : le toucher bref le déclenche sans ouvrir d\'infobulle', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#essai-bouton').tap();
    expect(await page.evaluate(() => window.__clicsBouton)).toBe(1);
    await expect(bulle(page)).toHaveCount(0);
});

test('l\'infobulle ne bloque rien : aucun voile, aucun toucher intercepté, et elle tient dans 820 px', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#essai-titre').tap();
    await expect(bulle(page)).toBeVisible();
    const mesure = await page.evaluate(() => {
        const b = document.getElementById('tooltip-bulle');
        const r = b.getBoundingClientRect();
        return { gauche: r.left, droite: r.right, pointeur: getComputedStyle(b).pointerEvents, largeur: window.innerWidth };
    });
    expect(mesure.pointeur).toBe('none');
    expect(mesure.gauche).toBeGreaterThanOrEqual(0);
    expect(mesure.droite).toBeLessThanOrEqual(mesure.largeur);

    // Le bouton reste touchable pendant que la bulle est ouverte, et ce toucher la referme.
    await deuxImages(page);
    await page.locator('#essai-bouton').tap();
    expect(await page.evaluate(() => window.__clicsBouton)).toBe(1);
    await expect(bulle(page)).toHaveCount(0);
});

// DÉCISION DE GRÉGOIRE DU 5 DÉC. 2026 (11 h 34) : l'étiquette d'une case à cocher ou d'un bouton radio garde son geste.
// Break-test : sans `hoverEtiquetteDeCase` dans `hoverOuvreAuToucher`, le premier essai rougit (la case ne se coche pas).
test('l\'étiquette d\'une case ou d\'un bouton radio : toucher ses mots coche ou choisit, sans infobulle ; pas de pointillé sous celle qui enveloppe', async ({ page }) => {
    await ouvrir(page);
    const mots = await page.locator('#essai-case').boundingBox();
    await page.touchscreen.tap(mots.x + mots.width - 12, mots.y + mots.height / 2);   // sur les mots, loin de la case
    await expect(page.locator('#essai-coche')).toBeChecked();
    await expect(bulle(page)).toHaveCount(0);
    await page.locator('#essai-designe').tap();
    await expect(page.locator('#essai-radio')).toBeChecked();
    await expect(bulle(page)).toHaveCount(0);
    // Le pointillé : absent sous l'étiquette qui enveloppe sa case, présent sous une étiquette ordinaire (témoin).
    const trait = (id) => page.locator(id).evaluate((el) => getComputedStyle(el).textDecorationLine);
    expect(await trait('#essai-case')).toBe('none');
    expect(await trait('#essai-etiquette')).toBe('underline');
    // Une étiquette qui DÉSIGNE sa case par `for` ne se reconnaît pas en CSS : l'application n'en a aucune à infobulle.
    const designees = await page.evaluate(() => [...document.querySelectorAll('label[for][data-tooltip]')]
        .filter((l) => !l.closest('#essai-infobulle') && l.control && /^(checkbox|radio)$/.test(l.control.type)).map((l) => l.htmlFor));
    expect(designees, 'une étiquette `for` à infobulle désigne une case : le pointillé de css/accompagnement.css ne la voit pas').toEqual([]);
});

test('l\'appui long sur l\'étiquette d\'une case ouvre son infobulle', async ({ page }) => {
    await ouvrir(page);
    // Un appui long, par les événements du doigt (Playwright n'a pas ce geste ; WebKit de bureau refuse `new Touch`).
    const doigt = (type) => page.locator('#essai-case').evaluate((el, t) => {
        const r = el.getBoundingClientRect();
        const point = { identifier: 1, target: el, clientX: r.right - 12, clientY: r.top + r.height / 2 };
        let evenement;
        try {
            const touche = new Touch(point);
            evenement = new TouchEvent(t, { bubbles: true, cancelable: true, touches: t === 'touchend' ? [] : [touche], changedTouches: [touche] });
        } catch (e) {
            evenement = new Event(t, { bubbles: true, cancelable: true });
            Object.defineProperty(evenement, 'touches', { value: t === 'touchend' ? [] : [point] });
            Object.defineProperty(evenement, 'changedTouches', { value: [point] });
        }
        el.dispatchEvent(evenement);
    }, type);
    await doigt('touchstart');
    await expect(bulle(page)).toBeVisible();   // la minuterie de l'appui long (400 ms) a sonné
    await doigt('touchend');
    await expect(bulle(page)).toBeVisible();
});

// #1356 (29 déc. 2026) — LA BULLE ORPHELINE. La bulle se prépare, puis se montre à l'image suivante. Une fermeture tombée
// entre les deux (la page défile) était oubliée : la bulle se montrait quand même, et la fin du survol ne la fermait plus.
test('à la souris, une bulle fermée par un défilement avant d\'être montrée ne se montre pas ; la suivante s\'ouvre et se ferme', async ({ browser }) => {
    const contexte = await browser.newContext({ hasTouch: false, viewport: { width: 1180, height: 820 } });
    const page = await contexte.newPage();
    await ouvrir(page);
    await page.evaluate(() => {
        window.accompagnement.afficherHover(document.getElementById('essai-titre'));
        window.dispatchEvent(new Event('scroll'));
    });
    await deuxImages(page);
    await expect(bulle(page)).toHaveCount(0);

    // Témoin : sans défilement, le même survol ouvre la bulle, et sa fin la ferme.
    await page.locator('#essai-titre').hover();
    await expect(bulle(page)).toBeVisible();
    await page.locator('#essai-ailleurs').hover();
    await expect(bulle(page)).toHaveCount(0);
    await contexte.close();
});
