import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// RETOUCHE DU 4 DÉC. 2026, AU SOIR — UNE ICÔNE « i » N'OUVRE QUE SA FENÊTRE.
//
// Défaut vu par Grégoire sur l'iPad (Suivi › Groupe) : toucher l'icône « i » du titre « Observation globale des besoins
// d'intervention » ouvrait la fenêtre « Conseil » ET l'infobulle du titre, dessinée par-dessus la fenêtre.
// Ce banc tient l'écran réel et ses deux icônes logées dans un titre porteur d'infobulle, les seules de l'application
// (le recensement est lui-même jugé : une troisième devra y passer).
//
// BREAK-TESTS (4 déc. 2026), sur js/accompagnement.js :
//   · le code d'avant la retouche : six essais rougissent, dont les deux touchers de l'icône (Chromium tactile
//     reproduit le défaut : la bulle du titre s'ouvre par-dessus la fenêtre) et les deux survols de l'icône ;
//   · sans `hoverRepereCouvert` dans `afficherHover` : « sous la fenêtre ouverte… » rougit ;
//   · sans `hoverVientDUneIcone` à `mouseenter` : « s'attarder sur l'icône… » rougit ;
//   · sans `hoverFermerSiCouverte` au clic : « l'appui long sur le titre… » rougit.
// Ce banc est né sous Chromium. Adapté à WebKit de bureau à l'assemblage de la 1.266.0 (4 déc. au soir) : voir
// `toucherIcone` et l'appui long. Le toucher de WebKit sur l'iPad n'est pas mesuré ici.
// BREAK-TESTS SOUS WEBKIT DE BUREAU (4 déc. 2026, assemblage) : sans `hoverFermerSiCouverte` au clic, les deux « appui
// long » rougissent ; avec le code d'avant la retouche, les deux « s'attarder sur l'icône » rougissent, et eux seuls :
// WebKit de bureau ne reproduit PAS le défaut du toucher de l'icône (les deux « toucher l'icône » et les deux « arriver
// et cliquer » y restent verts avant comme après). La preuve de ces quatre-là est celle de Chromium ; l'iPad reste à voir.

// ↻ 8 déc. 2026 (les « i » tranchés par Grégoire) : `note-indicateurs` est partie, fondue dans la bulle `tdb-observer` ;
// il reste une icône logée dans un titre porteur d'infobulle.
const ICONES = [
    { note: 'note-apprentissage', infobulle: 'tdb-intervenir' }
];

const bulle = (page) => page.locator('#tooltip-bulle.tooltip-visible');
const fenetre = (page) => page.locator('#primo-popup.active');
/** Plus long que le délai d'affichage d'une infobulle (400 ms) et que l'appui long. Aucune pause réelle : l'horloge de
 *  la page est tenue par le banc (`page.clock`), qui fait passer ce temps et sonner les minuteries d'un coup. */
const APRES_LE_DELAI = 800;

/** Toucher une icône « i ». Chromium tactile fabrique le clic du toucher. WebKit de bureau n'en fabrique pas pour un
 *  `<span>` (mesuré le 4 déc. 2026 à l'assemblage de la 1.266.0, identique sur main d6bdb485d : `touchstart` et
 *  `touchend`, rien d'autre ; un `<button>` reçoit son clic). Le banc donne alors lui-même la suite de souris qu'un
 *  iPad fabrique après un toucher (arrivée du pointeur, clic). Le toucher de WebKit sur l'iPad reste non mesuré ici. */
async function toucherIcone(page, icone) {
    await page.evaluate(() => {
        window.__clicDuToucher = 0;
        document.addEventListener('click', () => { window.__clicDuToucher += 1; }, { capture: true, once: true });
    });
    await icone.tap();
    if (!(await page.evaluate(() => window.__clicDuToucher))) await icone.click();
}

async function ouvrirSuiviGroupe(page) {
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(() => { window.afficherSection('suivi'); window.afficherSousSection('suivi-groupe'); });
    await expect(page.locator('#suivi-groupe .primo-aide[data-target="note-apprentissage"]')).toBeVisible();
    // La première carte se redessine à l'arrivée : on attend que son icône soit le même nœud une demi-seconde durant.
    await page.evaluate(() => new Promise((fin) => {
        const icone = () => document.querySelector('#suivi-groupe .primo-aide[data-target="note-apprentissage"]');
        let vue = icone(), depuis = Date.now();
        const tic = setInterval(() => {
            const maintenant = icone();
            if (maintenant !== vue) { vue = maintenant; depuis = Date.now(); }
            else if (vue && Date.now() - depuis >= 500) { clearInterval(tic); fin(); }
        }, 50);
    }));
    await page.clock.install();   // à partir d'ici, le temps de la page n'avance que par `runFor`
}

test('le recensement : une icône « i » est logée dans un élément porteur d\'infobulle, celles de Suivi › Groupe', async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 820 });
    await ouvrirSuiviGroupe(page);
    const logees = await page.evaluate(() => [...document.querySelectorAll('[data-tooltip] .primo-aide, [data-tooltip] .btn-aide-contextuelle')]
        .map((i) => ({ note: i.dataset.target || i.dataset.aide, infobulle: i.closest('[data-tooltip]').dataset.tooltip })));
    expect(logees).toEqual(ICONES);
});

for (const { note, infobulle } of ICONES) {
    test.describe(`l'icône « i » de ${note}, dans le titre porteur de ${infobulle}`, () => {
        test('à la souris : arriver sur l\'icône et cliquer ouvre la fenêtre, jamais l\'infobulle du titre', async ({ page }) => {
            await page.setViewportSize({ width: 1180, height: 820 });
            await ouvrirSuiviGroupe(page);
            const icone = page.locator(`#suivi-groupe .primo-aide[data-target="${note}"]`);
            await page.mouse.move(5, 5);
            await icone.hover();                       // le pointeur traverse le titre, puis l'icône
            await icone.click();
            await expect(fenetre(page)).toBeVisible();
            await page.clock.runFor(APRES_LE_DELAI);
            await expect(bulle(page), 'aucune infobulle par-dessus la fenêtre').toHaveCount(0);
            await expect(fenetre(page)).toBeVisible();
        });

        test('à la souris : s\'attarder sur l\'icône n\'ouvre pas l\'infobulle du titre ; sur le texte du titre, si', async ({ page }) => {
            await page.setViewportSize({ width: 1180, height: 820 });
            await ouvrirSuiviGroupe(page);
            const icone = page.locator(`#suivi-groupe .primo-aide[data-target="${note}"]`);
            await page.mouse.move(5, 5);
            await icone.hover();
            await page.clock.runFor(APRES_LE_DELAI);
            await expect(bulle(page)).toHaveCount(0);
            // Le titre garde son infobulle : la règle ne vaut que pour l'icône.
            await page.mouse.move(5, 5);
            await page.locator(`#suivi-groupe [data-tooltip="${infobulle}"] > span`).first().hover();
            await page.clock.runFor(APRES_LE_DELAI);
            await expect(bulle(page)).toBeVisible();
        });

        test('sous la fenêtre ouverte, le titre ne peut plus ouvrir son infobulle', async ({ page }) => {
            await page.setViewportSize({ width: 1180, height: 820 });
            await ouvrirSuiviGroupe(page);
            const icone = page.locator(`#suivi-groupe .primo-aide[data-target="${note}"]`);
            await icone.click();
            await expect(fenetre(page)).toBeVisible();
            // Le focus arrive sur le titre, sous le voile (le chemin du clavier, que le voile n'arrête pas).
            await page.evaluate((cle) => {
                const titre = document.querySelector(`#suivi-groupe [data-tooltip="${cle}"]`);
                titre.setAttribute('tabindex', '-1');
                titre.focus();
            }, infobulle);
            await page.clock.runFor(APRES_LE_DELAI);
            await expect(bulle(page)).toHaveCount(0);
        });
    });
}

test.describe('au doigt (820 × 1180)', () => {
    test.use({ hasTouch: true, viewport: { width: 820, height: 1180 } });
    for (const { note, infobulle } of ICONES) {
        test(`l'appui long sur le titre de ${note} ouvre son infobulle ; toucher ensuite l'icône ouvre la fenêtre et ferme la bulle`, async ({ page }) => {
            await ouvrirSuiviGroupe(page);
            const texte = page.locator(`#suivi-groupe [data-tooltip="${infobulle}"] > span`).first();
            await texte.evaluate((el) => el.scrollIntoView({ block: 'center' }));
            // Un appui long, par les vrais événements du doigt (Playwright n'a pas de geste « appui long »).
            const doigt = async (type) => texte.evaluate((el, t) => {
                const r = el.getBoundingClientRect();
                const point = { identifier: 1, target: el, clientX: r.left + 10, clientY: r.top + r.height / 2 };
                let evenement;
                try {
                    const touche = new Touch(point);
                    evenement = new TouchEvent(t, { bubbles: true, cancelable: true, touches: t === 'touchend' ? [] : [touche], changedTouches: [touche] });
                } catch (e) {
                    // WebKit de bureau refuse `new Touch` (« Illegal constructor ») : le même événement, ses doigts posés à la main.
                    evenement = new Event(t, { bubbles: true, cancelable: true });
                    Object.defineProperty(evenement, 'touches', { value: t === 'touchend' ? [] : [point] });
                    Object.defineProperty(evenement, 'changedTouches', { value: [point] });
                }
                el.dispatchEvent(evenement);
            }, type);
            await doigt('touchstart');
            await page.clock.runFor(600);
            await doigt('touchend');
            await page.clock.runFor(50);
            await expect(bulle(page), 'l\'appui long sur le titre garde son infobulle').toBeVisible();
            await toucherIcone(page, page.locator(`#suivi-groupe .primo-aide[data-target="${note}"]`));
            await expect(fenetre(page)).toBeVisible();
            await page.clock.runFor(50);
            await expect(bulle(page), 'la bulle ne reste pas par-dessus la fenêtre').toHaveCount(0);
        });

        test(`toucher l'icône « i » de ${note} ouvre la fenêtre « Conseil », et elle seule ; son X la ferme`, async ({ page }) => {
            await ouvrirSuiviGroupe(page);
            const icone = page.locator(`#suivi-groupe .primo-aide[data-target="${note}"]`);
            await toucherIcone(page, icone);
            await expect(fenetre(page)).toBeVisible();
            await page.clock.runFor(APRES_LE_DELAI);
            await expect(bulle(page), 'aucune infobulle par-dessus la fenêtre').toHaveCount(0);
            await page.locator('#primo-popup .primo-popup-close').tap();
            await expect(fenetre(page)).toHaveCount(0);
            await page.clock.runFor(APRES_LE_DELAI);
            await expect(bulle(page), 'ni après la fermeture').toHaveCount(0);
        });
    }
});
