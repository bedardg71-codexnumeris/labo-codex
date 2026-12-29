import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// LE MÊME BAS DE PAGE PARTOUT (29 déc. 2026)
// =======================================================================
// Grégoire : « On peut mettre le même bas de page partout. » Un seul bas de page (index.html, #pied-de-page), sous toutes
// les sections des deux vues, avec la version, « la X est prête. Recharger » et « Nouveautés ». Trois écrans remplissent
// la fenêtre et n'en ont pas : la carte d'alignement, le tableau blanc, une copie ouverte dans Annoter ou Évaluer.
// Le contenu et la mise en page du pied : `harness/pied-de-page-de-banc.js` et `pied-de-page-et-assistance-2026-11-10`.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

const PAGES = [
    ['accueil', null], ['conception', 'conception-materiel'], ['conception', 'conception-pratiques-notation'], ['calendrier', 'calendrier-vue'],
    ['suivi', 'suivi-groupe'], ['suivi', 'suivi-profil'], ['evaluations', 'evaluations-liste'], ['evaluations', 'evaluations-annoter'],
    ['animation', 'animation-tirage'], ['labo', 'labo-comparateur'], ['reglages', 'reglages-a-propos'], ['aide', 'aide-commencer']
];
const PLEIN_ECRAN = [['conception', 'conception-carte'], ['animation', 'animation-tableau-blanc']];

const pied = (page) => page.locator('.accueil-pied');
const aller = (page, section, sous) => page.evaluate(([s, ss]) => { afficherSection(s); if (ss) afficherSousSection(ss); }, [section, sous]);

/** Le pied suit le contenu de la page, une fois, sans rien faire déborder. */
async function jugerLaPlace(page, ou) {
    await expect(pied(page), `${ou} : un seul bas de page, visible`).toBeVisible();
    await expect(page.locator('.accueil-pied-version'), ou).toHaveText(/^Luciole, bêta publique \d+\.\d+\.\d+ · build \d{4}-\d{4}$/);
    await expect(page.locator('.accueil-pied-version-prete'), ou).toHaveText('– la 9.0.0 est prête. Recharger');
    await expect(page.locator('.accueil-pied-version-prete'), ou).toBeVisible();
    await expect.poll(() => page.evaluate(() => {
        const p = document.querySelector('.accueil-pied').getBoundingClientRect();
        const s = document.querySelector('.section.active').getBoundingClientRect();
        return { sousLaSection: p.top >= s.bottom - 1, deborde: document.documentElement.scrollWidth > window.innerWidth };
    }), { message: ou }).toEqual({ sousLaSection: true, deborde: false });
}

for (const [largeur, hauteur] of [[1180, 820], [390, 844]]) {
    test(`vue étendue, ${largeur} px : le bas de page est sous chaque page, sauf sous la carte et le tableau blanc`, async ({ page }) => {
        test.setTimeout(120000);
        await page.setViewportSize({ width: largeur, height: hauteur });
        await page.goto(indexHtml);
        await attendreApplication(page);
        await page.evaluate(() => signalerVersionPrete('9.0.0', '1231-2359'));
        for (const [s, ss] of PAGES) {
            await aller(page, s, ss);
            await jugerLaPlace(page, ss || s);
        }
        for (const [s, ss] of PLEIN_ECRAN) {
            await aller(page, s, ss);
            await expect(page.locator('#' + ss), ss).toBeVisible();
            await expect(pied(page), `${ss} : l'écran entier est à la surface de travail`).toBeHidden();
        }
        await aller(page, 'accueil', null);
        await expect(pied(page), 'il revient').toBeVisible();
    });
}

test('une copie ouverte dans Annoter garde sa hauteur : pas de bas de page sous elle', async ({ page }) => {
    await page.goto(indexHtml);
    await attendreApplication(page);
    await aller(page, 'evaluations', 'evaluations-annoter');
    await expect(pied(page)).toBeVisible();
    await page.evaluate(() => {
        const layout = document.createElement('div');
        layout.className = 'travaux-visionneuse-layout';
        document.getElementById('evaluations-annoter').appendChild(layout);
    });
    await expect(pied(page)).toBeHidden();
    await aller(page, 'evaluations', 'evaluations-liste');   // la copie reste ouverte derrière
    await expect(pied(page)).toBeVisible();
});

test('vue simple : le même bas de page sur les cinq pages, « Nouveautés » s\'ouvre, les gestes font 44 px', async ({ page }) => {
    // L'application s'ouvre en vue étendue sous un banc (`vueAuDemarrage`) : ce banc éteint le drapeau, comme vue-simple.spec.js.
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    await expect(page.locator('body')).toHaveClass(/\bvue-simple\b/);
    await page.evaluate(() => signalerVersionPrete('9.0.0', '1231-2359'));
    for (const [largeur, hauteur] of [[1180, 820], [820, 1180], [390, 844]]) {
        await page.setViewportSize({ width: largeur, height: hauteur });
        for (const s of ['accueil', 'classe', 'pratique', 'resultats', 'note']) {
            await page.evaluate((s) => afficherSection('simple-' + s), s);
            await expect(page.locator('#section-simple-' + s)).toBeVisible();
            await jugerLaPlace(page, `vue simple, ${s}, ${largeur} px`);
        }
    }
    for (const b of await pied(page).locator('button').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await page.locator('#bandeau-mise-a-jour .bandeau-mise-a-jour-close').click();   // il couvre le bas de la page tant qu'on ne le ferme pas
    await expect(page.locator('#bandeau-mise-a-jour')).not.toHaveClass(/\bvisible\b/);
    await pied(page).locator('.accueil-pied-lien').click();
    await expect(page.locator('#modalNouveautes')).toBeVisible();
});
