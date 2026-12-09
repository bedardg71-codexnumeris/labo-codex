import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ouvrirEspaceVide, ouvrirPanneau, capture } from './harness/classe-de-banc.js';

// =======================================================================
// LE PIED DE PAGE ET LE PANNEAU « ASSISTANCE » (10 nov. 2026, Grégoire, 20 h, sur captures)
// =======================================================================
//
// a) Pied de page : « Nouveautés » sur la même ligne que la version, à côté d'elle ; dessous, la
//    devise de l'application, dans le style de celle de Codex Numeris (italique, discrète) :
//    « Suivre l'apprentissage, soutenir l'enseignement. » (ses mots, validés).
// b) Panneau « Assistance » : l'interrupteur « Aide dans les pages » et sa ligne montent juste
//    sous la présentation, avant « Tes parcours ». Aucun mot ne change.
//
// Les deux ne paraissent qu'en vue étendue : la vue simple n'a ni ce pied de page ni l'entrée
// « Assistance » (mesuré le 10 nov. sous WebKit, espace vide, 820 px). D'où ce banc, en vue
// étendue, à 820 px (iPad en portrait) et à 390 px (téléphone), en clair et en sombre.
// ↻ 8 déc. 2026, 19 h 02 (Grégoire) : la devise de l'application part du pied (elle est dans le logo) ; la version et
//    le build sur une ligne, « Nouveautés » sur la suivante, alignés contre le filet.
// Captures : CAPTURES_PARCOURS=1 → « plans de travail/captures-2026-11-10-pied-et-assistance/ ».

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOSSIER = process.env.CAPTURES_PARCOURS
    ? path.resolve(__dirname, '..', '..', 'plans de travail', 'captures-2026-11-10-pied-et-assistance')
    : '';

async function poserLeTheme(page, theme) {
    await page.evaluate((clair) => {
        definirPreference('modeClair', clair);
        document.body.classList.toggle('mode-clair', clair);
    }, theme === 'clair');
}

const boite = (page, sel) => page.locator(sel).first().evaluate((e) => {
    const r = e.getBoundingClientRect();
    return { haut: r.top, bas: r.bottom, gauche: r.left, droite: r.right, milieu: (r.top + r.bottom) / 2 };
});

for (const largeur of [820, 390]) {
    for (const theme of ['sombre', 'clair']) {
        test(`pied de page et « Assistance », vue étendue, ${largeur} px, ${theme}`, async ({ page }) => {
            test.setTimeout(120000);
            const erreurs = [];
            page.on('pageerror', (e) => erreurs.push(e.message));
            await ouvrirEspaceVide(page, largeur, { hauteur: largeur === 390 ? 844 : 1180 });
            await poserLeTheme(page, theme);
            expect(await page.evaluate(() => document.body.classList.contains('vue-simple'))).toBe(false);

            // a) Le pied de page.
            await page.evaluate(() => afficherSection('accueil'));
            const pied = page.locator('.accueil-pied-application');
            await expect(pied).toBeVisible();
            // Le build à côté de la version (Grégoire, 11 nov. 2026 : « c'est le lieu le plus rapide pour l'identifier »),
            // lu de version.js : celui du code chargé.
            const attendu = await page.evaluate(() => `Bêta publique ${window.__VERSION__.beta} · build ${window.__VERSION__.build}`);
            expect(attendu).toMatch(/^Bêta publique \d+\.\d+\.\d+ · build \d{4}-\d{4}$/);   // « build », lu au lecteur d'écran
            await expect(pied.locator('.accueil-pied-version')).toHaveText(attendu);
            // Le libellé du lien, sans la pastille (son banc est `pages-sans-doublons-2026-11-07`).
            const lienN = pied.locator('.accueil-pied-lien');
            await expect(lienN).toHaveText(/^Nouveautés( \(disponibles\))?$/);
            expect(await lienN.evaluate((b) => [...b.childNodes]
                .filter((n) => !(n.nodeType === 1 && n.classList.contains('pastille-nouveautes')))
                .map((n) => n.textContent).join(''))).toBe('Nouveautés');
            await expect(pied.locator('.accueil-pied-tagline'), 'plus de devise : elle est dans le logo').toHaveCount(0);

            // Deux lignes : la version (une seule ligne), puis « Nouveautés » dessous, tous deux contre le filet.
            const version = await boite(page, '.accueil-pied-application .accueil-pied-version');
            const lien = await boite(page, '.accueil-pied-application .accueil-pied-lien');
            expect(version.bas - version.haut, 'la version sur une seule ligne').toBeLessThan(30);
            expect(lien.haut, '« Nouveautés » sous la version').toBeGreaterThanOrEqual(version.bas - 1);
            if (largeur > 600) expect(Math.abs(lien.droite - version.droite), 'alignés à droite, contre le filet').toBeLessThanOrEqual(1);
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'aucun débordement horizontal').toBe(true);
            await page.locator('.accueil-pied').scrollIntoViewIfNeeded();
            await capture(page, DOSSIER, `pied-${largeur}-${theme}`);

            // b) Le panneau « Assistance » : l'aide juste sous la présentation, avant « Tes parcours ».
            await ouvrirPanneau(page);
            const ordre = await page.evaluate(() => {
                const p = document.getElementById('panneau-assistance');
                const intro = p.querySelector('.assistance-intro');
                const aide = p.querySelector('.assistance-aide');
                const intitule = p.querySelector('.assistance-intitule');
                return {
                    aideSuitIntro: intro.nextElementSibling === aide,
                    aideAvantParcours: !!(aide.compareDocumentPosition(intitule) & Node.DOCUMENT_POSITION_FOLLOWING),
                    hautAide: aide.getBoundingClientRect().top,
                    hautIntitule: intitule.getBoundingClientRect().top
                };
            });
            expect(ordre.aideSuitIntro, 'l\'aide juste sous la présentation').toBe(true);
            expect(ordre.aideAvantParcours, 'avant « Tes parcours »').toBe(true);
            expect(ordre.hautAide).toBeLessThan(ordre.hautIntitule);
            // Aucun mot ne change.
            await expect(page.locator('#assistance-aide-titre')).toHaveText('Aide dans les pages');
            await expect(page.locator('#assistance-aide-ligne')).toHaveText('Infobulles et flèches qui expliquent ce que tu touches.');
            await expect(page.locator('#assistance-intitule')).toHaveText('Tes parcours');
            await expect(page.locator('#assistance-interrupteur')).toBeVisible();
            await capture(page, DOSSIER, `assistance-${largeur}-${theme}`);

            expect(erreurs, erreurs.join(' | ')).toEqual([]);
        });
    }
}
