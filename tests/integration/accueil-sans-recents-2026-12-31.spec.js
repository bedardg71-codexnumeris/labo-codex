import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// « MONTRER MES RACCOURCIS RÉCENTS » — 31 DÉCEMBRE 2026
// =======================================================================
// Grégoire, 31 déc. 2026 : « On pourrait retirer les cartes "récentes" si l'utilisateur le souhaite. »
// Un interrupteur au bas de « Personnaliser ton accueil » : éteint, plus aucun raccourci « Récent », pour de bon ;
// le choix est rangé avec les raccourcis (`outilsAccueil.sansRecents`) et tient au rechargement.
// Aucune donnée d'élève : des identifiants d'écrans seulement.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const RECENTS = ['suivi-saisie', 'labo-bilan'];

async function ouvrir(page, largeur = 1180, { clair = false } = {}) {
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript((r) => { window.localStorage.setItem('laboCodex.outilsRecents', JSON.stringify(r)); }, RECENTS);
    await page.goto(indexHtml);
    await attendreApplication(page);
    await versLAccueil(page, clair);
}

const versLAccueil = (page, clair = false) => page.evaluate((c) => {
    document.body.classList.toggle('mode-clair', c);
    window.afficherSection('accueil');
    window.afficherAccueil();
}, clair);
const recentes = (page) => page.locator('#auj-to .auj-to-case--recente');
const range = (page) => page.evaluate(() => db.getSync('outilsAccueil', null));
const interrupteur = (page) => page.getByRole('switch', { name: /Montrer mes raccourcis récents/ });

test('au départ les récents paraissent ; l\'interrupteur n\'existe qu\'en personnalisation, allumé', async ({ page }) => {
    await ouvrir(page);
    await expect(recentes(page)).toHaveCount(2);
    await expect(interrupteur(page)).toBeHidden();
    await page.locator('#auj-to [data-to="reglage"]').click();
    await expect(interrupteur(page)).toBeVisible();
    await expect(interrupteur(page)).toHaveAttribute('aria-checked', 'true');
    expect(await range(page), 'rien n\'est écrit tant qu\'on n\'y touche pas').toBeNull();
});

test('éteint : plus aucun récent, c\'est rangé et annoncé ; « Annuler » les ramène ; le choix tient au rechargement', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#auj-to [data-to="reglage"]').click();
    await interrupteur(page).click();
    await expect(recentes(page)).toHaveCount(0);
    await expect(interrupteur(page)).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('#auj-to .auj-to-avis')).toHaveText('Raccourcis récents cachés');
    expect((await range(page)).sansRecents).toBe(true);

    await page.locator('#auj-to [data-to="annuler"]').click();
    await expect(recentes(page)).toHaveCount(2);
    await expect(interrupteur(page)).toHaveAttribute('aria-checked', 'true');
    expect('sansRecents' in (await range(page)), 'le champ disparaît, il ne devient pas false').toBe(false);

    await interrupteur(page).focus();
    await page.keyboard.press('Space');
    await expect(recentes(page)).toHaveCount(0);
    // Au clavier seulement : sous Safari du Mac, un clic de souris ne donne pas le focus à un bouton.
    await expect(interrupteur(page)).toBeFocused();
    await page.locator('#auj-to [data-to="reglage"]').click();   // « Terminé »
    await expect(recentes(page)).toHaveCount(0);
    await page.evaluate(() => db.flush());
    await page.reload();
    await attendreApplication(page);
    await versLAccueil(page);
    await expect(page.locator('#auj-to .auj-to-case').first()).toBeVisible();
    await expect(recentes(page)).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('laboCodex.outilsRecents'))), 'les récents restent notés sur l\'appareil').toEqual(RECENTS);

    // Retirer un raccourci ne rallume rien ; rallumer ramène les récents tels qu'ils étaient.
    await page.locator('#auj-to [data-to="reglage"]').click();
    await page.locator('#auj-to .auj-to-case [data-to="retirer"]').first().click();
    expect((await range(page)).sansRecents).toBe(true);
    await interrupteur(page).click();
    await expect(recentes(page)).toHaveCount(2);
    await expect(page.locator('#auj-to .auj-to-avis')).toHaveText('Raccourcis récents montrés');
});

for (const [largeur, clair] of [[390, false], [820, true], [1180, false]]) {
    test(`à ${largeur} px, ${clair ? 'clair' : 'sombre'} : l'interrupteur tient dans la page, 44 px au moins`, async ({ page }) => {
        await ouvrir(page, largeur, { clair });
        await page.locator('#auj-to [data-to="reglage"]').click();
        await interrupteur(page).scrollIntoViewIfNeeded();
        const b = await interrupteur(page).boundingBox();
        expect(b.height).toBeGreaterThanOrEqual(44);
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(largeur);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
}
