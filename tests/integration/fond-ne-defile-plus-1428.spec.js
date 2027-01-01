import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// #1428 (31 déc. 2026) — LE FOND NE DÉFILE PLUS DERRIÈRE UNE FENÊTRE OUVERTE.
//
// Vécu par Grégoire sur l'iPad, en 1.317.0, dans la bibliothèque des cours : « La liste dans la biblio est fixe,
// c'est le fond en arrière qui défile au toucher. »
//
// LA CAUSE, MESURÉE ICI AVANT LE CORRECTIF (Chromium et WebKit) : rien ne retenait la page. Une fenêtre dont le
// contenu ne dépasse pas ne défile pas, et le geste (doigt ou molette) passait à la page, que le geste parte de la
// fenêtre ou du voile. Une fenêtre longue défilait, puis, au bout de sa course, la page prenait le relais.
//
// LE CORRECTIF : une seule règle (styles.css, « #1428 ») retient la page tant qu'un voile qui la couvre est dans le
// document. Aucun script : des fenêtres empilées ou une fenêtre qui se ferme pour se redessiner ne changent rien.
//
// ▣ CE QUE LE BANC JUGE : bibliothèque courte (geste sur la fenêtre, puis sur le voile), bibliothèque longue (la
//   liste défile, la page non, même au bout de la liste), fenêtre `.modal-overlay`, deux fenêtres empilées (fermer
//   celle du dessus ne libère pas la page), position rendue à la fermeture, page libre ensuite. Sans largeur qui saute.
// ▣ BREAK-TEST : sans la règle de styles.css, les cinq essais rougissent (« la page n'a pas bougé »).
//
// Le doigt est joué sous Chromium (geste tactile de synthèse) ; WebKit n'en offre pas ici : la molette seule.
// ⚠ L'iPad seul tranche : ni Chromium ni le WebKit de bureau ne sont le Safari de l'iPad. Données FICTIVES.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

const DEPART = 160;   // où la page est posée avant d'ouvrir une fenêtre

test.use({ viewport: { width: 1180, height: 620 }, hasTouch: true });

async function ouvrir(page, nbCours) {
    page.setDefaultTimeout(15000);
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        localStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => {
            const req = indexedDB.deleteDatabase('LaboCodexDB');
            req.onsuccess = req.onerror = req.onblocked = () => res();
            setTimeout(res, 1500);
        });
    });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.addStyleTag({ content: '#overlay-backup-reminder { display: none !important; }' });
    await page.evaluate((n) => {
        db.setSync('cours', Array.from({ length: n }, (_, i) => ({
            id: 'COURS_FIC_' + i, codeCours: 'FIC-' + (100 + i), nomCours: 'Cours fictif ' + (i + 1),
            competence: 'Compétence fictive du cours ' + (i + 1) + '.', dansBibliotheque: true
        })));
    }, nbCours);
    const marge = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    expect(marge, 'la page défile : sans cela, le banc ne mesurerait rien').toBeGreaterThan(DEPART + 400);
    await page.evaluate((y) => window.scrollTo(0, y), DEPART);
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(DEPART);
}

const images = (page) => page.evaluate(() => new Promise((fin) => {
    let n = 0;
    (function tour() { if (++n > 12) fin(); else requestAnimationFrame(tour); })();
}));
const positionPage = (page) => page.evaluate(() => Math.round(window.scrollY));
const largeurPage = (page) => page.evaluate(() => document.documentElement.clientWidth + '/' + Math.round(document.body.getBoundingClientRect().width));

/** Les gestes offerts par le moteur : la molette partout, le doigt sous Chromium. Chacun tire la page de 300 px vers le bas. */
function gestes(page, browserName) {
    const liste = [{
        nom: 'molette',
        faire: async (x, y) => { await page.mouse.move(x, y); await page.mouse.wheel(0, 300); await images(page); }
    }];
    if (browserName === 'chromium') {
        liste.push({
            nom: 'doigt',
            faire: async (x, y) => {
                // Un doigt posé, tiré de 300 px vers le haut en douze pas, puis levé.
                const cdp = await page.context().newCDPSession(page);
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
                for (let i = 1; i <= 12; i++) {
                    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 25 }] });
                    await page.evaluate(() => new Promise((fin) => requestAnimationFrame(fin)));
                }
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
                await cdp.detach();
                await images(page);
            }
        });
    }
    return process.env.GESTE ? liste.filter((g) => g.nom === process.env.GESTE) : liste;   // GESTE=doigt : un seul geste, pour le break-test
}

const centre = async (locator) => {
    const b = await locator.boundingBox();
    return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
};

/** Témoin : sans fenêtre, le même geste déplace bien la page (sinon un vert ne prouverait rien). */
async function pageLibre(page, browserName) {
    for (const g of gestes(page, browserName)) {
        await page.evaluate((y) => window.scrollTo(0, y), DEPART);
        await g.faire(590, 400);
        await expect.poll(() => positionPage(page), { message: 'sans fenêtre, la page défile (' + g.nom + ')' }).toBeGreaterThan(DEPART + 100);
    }
    await page.evaluate((y) => window.scrollTo(0, y), DEPART);
    await expect.poll(() => positionPage(page)).toBe(DEPART);
}

test('#1428 · bibliothèque courte : la page ne bouge pas, que le geste parte de la fenêtre ou du voile', async ({ page, browserName }) => {
    await ouvrir(page, 3);
    await pageLibre(page, browserName);
    const largeurAvant = await largeurPage(page);
    await page.evaluate(() => ouvrirModalBibliothequeCours());
    const fenetre = page.locator('#modalBibliothequeCours .biblio2-fenetre');
    await expect(fenetre).toBeVisible();
    expect(await fenetre.evaluate((f) => f.scrollHeight <= f.clientHeight), 'la fenêtre ne défile pas : c\'est le cas vécu').toBe(true);
    expect(await positionPage(page), 'aucun saut à l\'ouverture').toBe(DEPART);
    expect(await largeurPage(page), 'la largeur ne saute pas à l\'ouverture').toBe(largeurAvant);

    const c = await centre(fenetre);
    for (const g of gestes(page, browserName)) {
        await g.faire(c.x, c.y);
        expect(await positionPage(page), g.nom + ' sur la fenêtre').toBe(DEPART);
        await g.faire(40, 560);
        expect(await positionPage(page), g.nom + ' sur le voile').toBe(DEPART);
    }

    await page.locator('#modalBibliothequeCours .biblio2-fermer').click();
    await expect(page.locator('#modalBibliothequeCours')).toHaveCount(0);
    expect(await positionPage(page), 'la page est où elle était').toBe(DEPART);
    expect(await largeurPage(page), 'la largeur ne saute pas à la fermeture').toBe(largeurAvant);
    await pageLibre(page, browserName);
});

test('#1428 · bibliothèque longue : la liste défile, la page non, même au bout de la liste', async ({ page, browserName }) => {
    await ouvrir(page, 24);
    await page.evaluate(() => ouvrirModalBibliothequeCours());
    const fenetre = page.locator('#modalBibliothequeCours .biblio2-fenetre');
    await expect(fenetre).toBeVisible();
    expect(await fenetre.evaluate((f) => f.scrollHeight - f.clientHeight), 'la liste dépasse').toBeGreaterThan(300);
    const c = await centre(fenetre);
    for (const g of gestes(page, browserName)) {
        await fenetre.evaluate((f) => { f.scrollTop = 0; });
        await g.faire(c.x, c.y);
        await expect.poll(() => fenetre.evaluate((f) => f.scrollTop), { message: 'la liste défile (' + g.nom + ')' }).toBeGreaterThan(100);
        expect(await positionPage(page), g.nom + ' : la page ne bouge pas').toBe(DEPART);
        // Au bout de sa course : le geste ne passe pas à la page.
        await fenetre.evaluate((f) => { f.scrollTop = f.scrollHeight; });
        await g.faire(c.x, c.y);
        await g.faire(c.x, c.y);
        expect(await positionPage(page), g.nom + ' au bout de la liste').toBe(DEPART);
    }
});

test('#1428 · fenêtre `.modal-overlay` (une question de l\'application) : la page ne bouge pas', async ({ page, browserName }) => {
    await ouvrir(page, 3);
    await page.evaluate(() => { window.__reponse = window.uiDialogues.confirmerAction({ titre: 'Question fictive', message: 'Un message fictif.' }); });
    const question = page.locator('#overlay-ui-dialogue .modal-contenu');
    await expect(question).toBeVisible();
    const c = await centre(question);
    for (const g of gestes(page, browserName)) {
        await g.faire(c.x, c.y);
        expect(await positionPage(page), g.nom + ' sur la fenêtre').toBe(DEPART);
        await g.faire(40, 560);
        expect(await positionPage(page), g.nom + ' sur le voile').toBe(DEPART);
    }
    await page.locator('#overlay-ui-dialogue .modal-actions button').first().click();
    await expect(page.locator('#overlay-ui-dialogue')).toHaveCount(0);
    expect(await positionPage(page)).toBe(DEPART);
    await pageLibre(page, browserName);
});

test('#1428 · deux fenêtres empilées : fermer celle du dessus ne libère pas la page', async ({ page, browserName }) => {
    await ouvrir(page, 3);
    await page.evaluate(() => ouvrirModalBibliothequeCours());
    await expect(page.locator('#modalBibliothequeCours .biblio2-fenetre')).toBeVisible();
    await page.evaluate(() => { window.__reponse = window.uiDialogues.confirmerAction({ titre: 'Question fictive', message: 'Un message fictif.' }); });
    await expect(page.locator('#overlay-ui-dialogue .modal-contenu')).toBeVisible();
    for (const g of gestes(page, browserName)) {
        await g.faire(590, 300);
        expect(await positionPage(page), g.nom + ', deux fenêtres').toBe(DEPART);
    }
    await page.locator('#overlay-ui-dialogue .modal-actions button').first().click();
    await expect(page.locator('#overlay-ui-dialogue')).toHaveCount(0);
    await expect(page.locator('#modalBibliothequeCours .biblio2-fenetre')).toBeVisible();
    for (const g of gestes(page, browserName)) {
        await g.faire(40, 560);
        expect(await positionPage(page), g.nom + ', la bibliothèque reste ouverte').toBe(DEPART);
    }
    await page.locator('#modalBibliothequeCours .biblio2-fermer').click();
    await expect(page.locator('#modalBibliothequeCours')).toHaveCount(0);
    expect(await positionPage(page)).toBe(DEPART);
    await pageLibre(page, browserName);
});

test('#1428 · une bibliothèque qui se ferme pour se redessiner : la page reste où elle était, et retenue', async ({ page, browserName }) => {
    await ouvrir(page, 3);
    await page.evaluate(() => ouvrirModalBibliothequeCours());
    await expect(page.locator('#modalBibliothequeCours .biblio2-fenetre')).toBeVisible();
    const positions = await page.evaluate(async () => {
        const vues = [];
        const noter = () => vues.push(Math.round(window.scrollY));
        window.addEventListener('scroll', noter);
        for (let i = 0; i < 3; i++) {
            BibliothequeUI.fermerModal('modalBibliothequeCours');
            await ouvrirModalBibliothequeCours();
            await new Promise((fin) => requestAnimationFrame(() => requestAnimationFrame(fin)));
            noter();
        }
        window.removeEventListener('scroll', noter);
        return vues;
    });
    expect(positions.every((y) => y === DEPART), 'positions vues : ' + positions.join(', ')).toBe(true);
    for (const g of gestes(page, browserName)) {
        await g.faire(40, 560);
        expect(await positionPage(page), g.nom + ' après le redessin').toBe(DEPART);
    }
});

// L'aide contextuelle retenait la page par un style écrit sur `body` (js/accompagnement.js), vidé à la fermeture :
// fermée au-dessus d'une bibliothèque, elle aurait libéré la page trop tôt. Elle passe par la règle commune.
test('#1428 · l\'aide contextuelle, seule puis au-dessus d\'une bibliothèque : la règle commune, sans style sur `body`', async ({ page, browserName }) => {
    await ouvrir(page, 3);
    await page.evaluate(() => afficherAideContextuelle('accueil-donnees-demo'));
    await expect(page.locator('.aide-contextuelle-modal.active')).toBeVisible();
    expect(await page.evaluate(() => document.body.style.overflow), 'plus de style écrit sur body').toBe('');
    for (const g of gestes(page, browserName)) {
        await g.faire(40, 560);
        expect(await positionPage(page), g.nom + ', aide ouverte').toBe(DEPART);
    }
    await page.locator('.aide-contextuelle-modal .primo-popup-fermer').click();
    await expect(page.locator('.aide-contextuelle-modal.active')).toHaveCount(0);
    await pageLibre(page, browserName);

    await page.evaluate(() => ouvrirModalBibliothequeCours());
    await expect(page.locator('#modalBibliothequeCours .biblio2-fenetre')).toBeVisible();
    await page.evaluate(() => afficherAideContextuelle('accueil-donnees-demo'));
    await expect(page.locator('.aide-contextuelle-modal.active')).toBeVisible();
    await page.locator('.aide-contextuelle-modal .primo-popup-fermer').click();
    await expect(page.locator('.aide-contextuelle-modal.active')).toHaveCount(0);
    for (const g of gestes(page, browserName)) {
        await g.faire(40, 560);
        expect(await positionPage(page), g.nom + ', l\'aide fermée, la bibliothèque reste').toBe(DEPART);
    }
});

// L'en-tête collant : sans fenêtre, rien n'est retenu (la règle ne vise que les voiles recensés) ; sous une
// fenêtre, l'en-tête ne bouge pas (un `overflow: hidden` sur `body` aurait pu défaire `position: sticky`).
test('#1428 · sans fenêtre, `html` défile ; ouvrir une fenêtre ne déplace ni la page ni l\'en-tête', async ({ page }) => {
    await ouvrir(page, 3);
    const hautEntete = () => page.evaluate(() => Math.round(document.querySelector('header.entete').getBoundingClientRect().top));
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).not.toBe('hidden');
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect.poll(() => positionPage(page)).toBe(600);
    await images(page);
    const avant = await hautEntete();
    await page.evaluate(() => ouvrirModalBibliothequeCours());
    await expect(page.locator('#modalBibliothequeCours .biblio2-fenetre')).toBeVisible();
    await images(page);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe('hidden');
    expect(await positionPage(page), 'ouvrir une fenêtre ne ramène pas la page en haut').toBe(600);
    expect(await hautEntete(), 'l\'en-tête est où il était').toBe(avant);
    await page.locator('#modalBibliothequeCours .biblio2-fermer').click();
    await expect(page.locator('#modalBibliothequeCours')).toHaveCount(0);
    await images(page);
    expect(await positionPage(page)).toBe(600);
    expect(await hautEntete(), 'et encore après la fermeture').toBe(avant);
});
