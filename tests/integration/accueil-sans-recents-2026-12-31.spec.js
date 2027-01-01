import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// « MONTRER MES RACCOURCIS RÉCENTS » — 31 DÉCEMBRE 2026
// =======================================================================
// Grégoire, 31 déc. 2026 : « On pourrait retirer les cartes "récentes" si l'utilisateur le souhaite. »
// Un interrupteur en personnalisation, juste au-dessus des raccourcis (1er janv. 2027 ; d'abord au bas de la liste) : éteint, plus aucun raccourci « Récent », pour de bon ;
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
    // L'en-tête se resserre de 32 px une fois la page descendue, et l'accueil qui finit de s'ouvrir peut remonter la page :
    // on redescend au besoin et on mesure quand l'en-tête est resserré et que plus rien ne bouge depuis 300 ms.
    const hautAvant = await page.locator('#auj-to .auj-to-grille').evaluate(async (g) => {
        let haut = NaN;
        for (let calme = 0; calme < 6;) {
            if (window.scrollY === 0) g.scrollIntoView({ block: 'center' });
            await new Promise((r) => setTimeout(r, 50));
            const h = g.getBoundingClientRect().top;
            calme = h === haut && document.querySelector('body.entete-compacte') ? calme + 1 : 0;
            haut = h;
        }
        return haut;
    });
    // Le clic de Playwright peut faire défiler la page lui-même : ici, seul le geste de l'application compte.
    await page.locator('#auj-to [data-to="reglage"]').evaluate((b) => b.click());
    await expect(interrupteur(page)).toBeVisible();
    const hautApres = await page.locator('#auj-to .auj-to-grille').evaluate((g) => g.getBoundingClientRect().top);
    expect(Math.abs(hautApres - hautAvant), 'les cartes ne bougent pas sous le doigt quand l\'interrupteur paraît').toBeLessThanOrEqual(1);
    await expect(interrupteur(page)).toHaveAttribute('aria-checked', 'true');
    const [b, g] = [await interrupteur(page).boundingBox(), await page.locator('#auj-to .auj-to-grille').boundingBox()];
    expect(b.y + b.height, 'juste au-dessus des raccourcis, pas au bas de la liste').toBeLessThanOrEqual(g.y);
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
    await expect(interrupteur(page), 'il reste là quand les récents sont cachés').toBeVisible();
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

test('en personnalisation, les démarches tremblent comme les raccourcis ; au repos et en mouvement réduit, rien ne bouge', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));   // une première ouverture : « Débuter avec Luciole » paraît
    await ouvrir(page);
    await expect(page.locator('#aud')).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const animation = (sel) => page.locator(sel).first().evaluate((n) => getComputedStyle(n).animationName);
    const cible = '#aud .aud-etape';
    expect(await animation(cible)).toBe('none');
    await page.locator('#auj-to [data-to="reglage"]').click();
    expect(await animation('#auj-to .auj-to-tremble')).toBe('auj-to-tremble');
    expect(await animation(cible)).toBe('auj-to-tremble');
    expect(await page.locator('#aud .aud-etape').evaluateAll((n) => n.every((x) => getComputedStyle(x).animationName === 'auj-to-tremble')), 'toutes les cartes de la démarche ouverte').toBe(true);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await animation(cible)).toBe('none');
});
