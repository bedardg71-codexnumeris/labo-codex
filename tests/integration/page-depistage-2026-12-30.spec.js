import { test, expect } from '@playwright/test';
import path from 'node:path';
import { entrerDansLaDemo } from './harness/parcours-de-comparaison.js';

// LA PAGE SUIVI › DÉPISTAGE EN QUATRE CARTES (30 déc. 2026, #1424 ; dépistage, lot 7).
// Rapport : plans de travail/RAPPORT-2026-12-30-page-depistage.md. Tout se joue dans la démo (données fictives). Les règles sont en
// Vitest (tests/unit/page-depistage-2026-12-30.test.js). CAPTURES_LOT_7=<dossier> : les captures, 1180 et 820 px, clair et sombre.

const CAPTURES = process.env.CAPTURES_LOT_7 || '';
const CARTES = ['depistage-constats', 'depistage-forces-defis', 'depistage-intervention', 'depistage-affichage'];
const champ = (page, id) => page.locator('#' + id);
const seuils = (page) => page.evaluate(() => db.getSync('seuilsInterpretation', {}));

async function ouvrirLaPage(page) {
    // La page relit ses réglages un instant après s'être ouverte (js/navigation.js) : le champ vidé dit quand c'est fait.
    await page.evaluate(() => { document.getElementById('v2-pref-fenetre-patterns').value = ''; window.afficherSection('suivi'); window.afficherSousSection('suivi-depistage'); });
    await expect(champ(page, 'depistage-constats')).toBeVisible();
    await expect(champ(page, 'v2-pref-fenetre-patterns')).not.toHaveValue('');
}
async function taper(page, id, valeur) {
    await champ(page, id).fill(valeur);
    await champ(page, id).press('Tab');
}
const choisirGroupe = async (page, id) => {
    await page.selectOption('#selectGroupeCoursHeader', id);
    await page.waitForFunction((g) => (db.getSync('groupeCoursActif', null) || {}).id === g, id);
};

test.describe('La page Dépistage', () => {
    test.describe.configure({ timeout: 150000 });
    test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: 1180, height: 900 });
        await entrerDansLaDemo(page);
        await ouvrirLaPage(page);
    });

    test('quatre cartes, sans débordement, à 1180 et 820 px ; le sommaire mène à chacune', async ({ page }) => {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        for (const id of CARTES) {
            await page.locator(`#suivi-depistage .sommaire-page a[href="#${id}"]`).click();
            await expect(champ(page, id)).toBeInViewport();
        }
        if (CAPTURES) await page.addStyleTag({ content: '*, *::before { transition: none !important; } #bandeau-demo { display: none !important; }' });
        for (const largeur of [1180, 820]) {
            await page.setViewportSize({ width: largeur, height: 900 });
            await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
            const sortis = await page.evaluate(() => [...document.querySelectorAll('#suivi-depistage .carte-pilier *')].filter((e) => {
                const r = e.getBoundingClientRect(), c = e.closest('.carte-pilier').getBoundingClientRect();
                return r.width > 0 && (r.right > c.right + 1 || r.left < c.left - 1);
            }).map((e) => e.id || e.className));
            expect(sortis).toEqual([]);
            if (CAPTURES) for (const clair of [true, false]) {
                await page.evaluate((c) => document.body.classList.toggle('mode-clair', c), clair);
                await champ(page, 'suivi-depistage').screenshot({ path: path.join(CAPTURES, `page-${largeur}-${clair ? 'clair' : 'sombre'}.png`) });
            }
        }
        expect(erreurs).toEqual([]);
    });

    test('un nombre change le constat du profil, au clavier ; la remise rend le départ', async ({ page }) => {
        const constats = () => page.evaluate(() => obtenirEtudiantsCoursActif().map((e) => { const c = Constats.lire(e.da); return [...c.defis, ...c.forces].map((x) => x.code + x.phrases.join()); }));
        const avant = await constats();
        await champ(page, 'v2-constat-travaux').focus();
        await page.keyboard.press('ArrowUp');
        await page.keyboard.press('Tab');
        await expect(champ(page, 'v2-constat-resultats')).toBeFocused();
        await expect.poll(async () => (await seuils(page)).constats).toEqual({ travauxNonRemis: 2 });
        expect(await constats()).not.toEqual(avant);

        await taper(page, 'v2-pref-fenetre-patterns', '5');
        await taper(page, 'v2-constat-resultats', '5');
        await expect.poll(async () => (await seuils(page)).constats).toEqual({ travauxNonRemis: 2, resultatsConcernes: 5 });
        // Baisser le regardé ramène le concerné, sous les yeux.
        await taper(page, 'v2-pref-fenetre-patterns', '4');
        await expect(champ(page, 'v2-constat-resultats')).toHaveValue('4');
        await taper(page, 'v2-constat-ecart', '99');
        await expect(champ(page, 'v2-constat-ecart')).toHaveValue('30');
        expect(await page.evaluate(() => [obtenirNombreProductionsPourPatterns(), Constats.nombresRegles().resultatsRegardes])).toEqual([4, 4]);

        await page.getByRole('button', { name: 'Remettre les valeurs par défaut' }).click();
        await expect.poll(async () => 'constats' in (await seuils(page))).toBe(false);
        await expect(champ(page, 'v2-pref-fenetre-patterns')).toHaveValue('3');
        expect(await constats()).toEqual(avant);
    });

    test('les nombres choisis tiennent après un rechargement', async ({ page }) => {
        await taper(page, 'v2-constat-sans-trace', '7');
        await taper(page, 'v2-pref-fenetre-patterns', '6');
        // L'écriture dans IndexedDB finit après le geste ; au démarrage, c'est elle qui fait foi (db.js, #300).
        await expect.poll(() => page.evaluate(async () => { const s = await db.get('seuilsInterpretation'); return [s.nombreProductionsAnalyse, s.constats]; })).toEqual([6, { seancesSansTrace: 7 }]);
        await page.reload();
        await page.waitForFunction(() => window.dbReady && window.Constats);
        await ouvrirLaPage(page);
        await expect(champ(page, 'v2-constat-sans-trace')).toHaveValue('7');
        await expect(champ(page, 'v2-pref-fenetre-patterns')).toHaveValue('6');
    });

    test('« Par standards » : la phrase de l’écart change avec le groupe, page ouverte', async ({ page }) => {
        await expect(champ(page, 'v2-constat-ecart')).toBeVisible();
        await choisirGroupe(page, 'GC_DEMO_STD');
        await expect(champ(page, 'v2-constat-ecart')).toBeHidden();
        await expect(champ(page, 'v2-constat-ecart-en-niveaux')).toBeVisible();
        if (CAPTURES) await champ(page, 'depistage-constats').screenshot({ path: path.join(CAPTURES, 'constats-par-standards.png') });
        await choisirGroupe(page, 'GC_DEMO');
        await expect(champ(page, 'v2-constat-ecart')).toBeVisible();
    });

    test('chaque lien vers un réglage de la page le met sous les yeux', async ({ page }) => {
        for (const id of ['v2-pref-grille-reference', 'v2-pref-rai', 'v2-pref-solo', 'v2-pref-reponse-groupe', 'v2-pref-note-differee', 'v2-pref-depistage-acp']) {
            await page.evaluate((cible) => { window.afficherSousSection('suivi-liste'); window.ouvrirOutilsObservation(cible); }, id);
            await expect(champ(page, id), id).toBeInViewport();
        }
    });
});
