import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { versLEtape } from './harness/etapes.js';

// =======================================================================
// LE MÊME BAS DE PAGE SUR TOUS LES ACCUEILS (29 déc. 2026)
// =======================================================================
// Grégoire : « On peut mettre le même bas de page partout », précisé : « les pages de l'accueil, pas toutes les pages de
// l'application : vue simple, complète, services d'aide, ortho ». Un seul bas de page (index.html, #pied-de-page), avec
// la version, « la X est prête. Recharger » et « Nouveautés ».
// Son contenu et sa mise en page : `harness/pied-de-page-de-banc.js` et `pied-de-page-et-assistance-2026-11-10`.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const FORMATS = [[1180, 820], [820, 1180], [390, 844]];
const pied = (page) => page.locator('.accueil-pied');

/** Sous un banc, l'accueil est celui d'avant, sans démarche ; `vraieVue` éteint ce drapeau, comme vue-simple.spec.js. */
async function ouvrir(page, vraieVue) {
    if (vraieVue) await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
}

/** Le pied suit l'accueil, sans rien faire déborder, aux trois formats ; `plancher` : la hauteur des gestes. */
async function jugerLAccueil(page, ou, plancher) {
    await page.evaluate(() => signalerVersionPrete('9.0.0', '1231-2359'));
    for (const [width, height] of FORMATS) {
        await page.setViewportSize({ width, height });
        const ici = `${ou}, ${width} px`;
        await expect(pied(page), ici).toBeVisible();
        await expect(page.locator('.accueil-pied-version'), ici).toHaveText(/^Luciole, bêta publique \d+\.\d+\.\d+ · build \d{4}-\d{4}$/);
        await expect(page.locator('.accueil-pied-version-prete'), ici).toBeVisible();
        await expect(page.locator('.accueil-pied-version-prete'), ici).toHaveText('– la 9.0.0 est prête. Recharger');
        await expect.poll(() => page.evaluate(() => {
            const p = document.querySelector('.accueil-pied').getBoundingClientRect();
            const s = document.querySelector('.section.active').getBoundingClientRect();
            return { sousLaSection: p.top >= s.bottom - 1, deborde: document.documentElement.scrollWidth > window.innerWidth };
        }), { message: ici }).toEqual({ sousLaSection: true, deborde: false });
        for (const b of await pied(page).locator('button').all()) expect((await b.boundingBox()).height, ici).toBeGreaterThanOrEqual(plancher);
        if (process.env.CAPTURES && width === 820) {
            await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
            await page.screenshot({ path: path.join(process.env.CAPTURES, `accueil-${ou.replace(/\W+/g, '-')}.png`) });
        }
    }
    const fermer = page.locator('#bandeau-mise-a-jour .bandeau-mise-a-jour-close');   // il couvre le bas de la page tant qu'on ne le ferme pas
    await fermer.click();
    await expect(page.locator('#bandeau-mise-a-jour')).not.toHaveClass(/\bvisible\b/);
    await pied(page).locator('.accueil-pied-lien').click();
    await expect(page.locator('#modalNouveautes'), `${ou} : « Nouveautés » s'ouvre`).toBeVisible();
    await page.locator('#modalNouveautes [data-action="fermerModalNouveautes"]').first().click();
    await page.setViewportSize({ width: 1180, height: 820 });
}

test('sous l\'accueil, sous aucune autre page', async ({ page }) => {
    await ouvrir(page, false);
    await jugerLAccueil(page, 'accueil', 32);
    for (const s of ['conception', 'calendrier', 'suivi', 'evaluations', 'animation', 'labo', 'reglages', 'aide']) {
        await page.evaluate((s) => afficherSection(s), s);
        await expect(page.locator('#section-' + s)).toBeVisible();
        await expect(pied(page), s).toBeHidden();
    }
    await page.evaluate(() => afficherSection('accueil'));
    await expect(pied(page), 'il revient').toBeVisible();
});

test('première ouverture : sous l\'accueil, sous aucune étape de la démarche', async ({ page }) => {
    await ouvrir(page, true);
    await expect(page.locator('#aud')).toBeVisible();   // ↻ 30 déc. 2026 (accueil unique) : un espace vide s'ouvre sur l'accueil et sa démarche
    await jugerLAccueil(page, 'première ouverture', 32);
    for (const s of ['classe', 'pratique', 'resultats', 'note']) {
        await versLEtape(page, s);
        await expect(page.locator('#section-simple-' + s)).toBeVisible();
        await expect(pied(page), s).toBeHidden();
    }
});

for (const [nom, type] of [['orthopédagogie', null], ['centre d\'aide', 'centre-aide']]) {
    test(`${nom} : sous l'accueil du service, sous aucune autre page`, async ({ page }) => {
        test.setTimeout(60000);
        await page.setViewportSize({ width: 1180, height: 820 });
        await ouvrir(page, true);
        await page.locator('#entete-menu-bouton').click();
        await page.locator('#menu-ortho-vue').click();
        if (type) await page.locator(`input[name="rencontres-typeService"][value="${type}"]`).check();
        await page.locator('#rencontres-dateDebut').fill('2026-08-24');
        await page.locator('#rencontres-dateFin').fill('2026-12-18');
        await page.locator('#rencontres-nomService').fill('Mon service (fictif)');
        await page.locator('#rencontres-eleves').fill('Zoé Tremblay-Fictif');
        await page.locator('[data-action="creerMonService"]').click();
        await expect(page.locator('body')).toHaveClass(/vue-ortho/);
        // Le service n'a un accueil qu'une fois son premier dossier ouvert.
        await page.locator('#orthopedagogie-hote [data-action="VueOrthopedagogie.ouvrirDossier"]').first().click();
        await expect(page.locator('.ortho-nom-dossier')).toBeVisible();
        await expect(pied(page), 'un dossier').toBeHidden();
        const onglet = (mot) => page.locator('#ortho-navigation').getByRole('button', { name: mot, exact: true });
        await onglet('Accueil').click();
        await jugerLAccueil(page, nom, 44);
        for (const mot of ['Dossiers', 'Réglages du service']) {
            await onglet(mot).click();
            await expect(pied(page), mot).toBeHidden();
        }
    });
}
