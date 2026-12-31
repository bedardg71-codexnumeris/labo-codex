import { test, expect } from '@playwright/test';
import path from 'node:path';
import { entrerDansLaDemo } from './harness/parcours-de-comparaison.js';

// LES DEUX VUES DE SUIVI › DÉPISTAGE (30 déc. 2026, #1424, point 5 du lot 7). Contenu de la vue concise : Grégoire, 30 déc., 10 h 12.
// Joué dans la démo (données fictives) : le choix de la vue y vaut pour la visite. CAPTURES_LOT_7=<dossier> : les captures.

const CAPTURES = process.env.CAPTURES_LOT_7 || '';
const choix = (page, nom) => page.locator('#suivi-depistage > .vc-tete .vc-choix', { hasText: nom });
const onglet = async (page) => { await page.evaluate(() => { window.afficherSection('suivi'); window.afficherSousSection('suivi-liste'); window.afficherSousSection('suivi-depistage'); }); await expect(page.locator('#suivi-depistage')).toBeVisible(); };
const enVue = (page, vue) => expect(choix(page, vue)).toHaveAttribute('aria-pressed', 'true');
const champsVisibles = (page) => page.evaluate(() => [...document.querySelectorAll('#suivi-depistage input, #suivi-depistage select, #suivi-depistage button:not(.vc-choix)')].filter((n) => n.offsetParent).map((n) => n.id || n.dataset.action));
const PHRASES = ['Travaux non remis : à partir de 1', 'Sous le seuil minimal de réussite : 2 des 3 derniers résultats', 'Dernier résultat plus bas : d\'au moins 5 points que chacun des deux précédents',
    'Absences récentes : 2 des 5 dernières séances', 'Aucune trace depuis 3 séances, malgré la présence'];
const lire = (page) => page.locator('#depistage-constats-lus li:visible').allTextContents();
const choisirGroupe = async (page, id) => { await page.selectOption('#selectGroupeCoursHeader', id); await page.waitForFunction((g) => db.getSync('groupeCoursActif', null).id === g, id); };

test.describe('Suivi › Dépistage, vue concise et vue détaillée', () => {
    test.describe.configure({ timeout: 90000 });
    test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: 1180, height: 900 });
        await entrerDansLaDemo(page);
    });

    test('un élément par carte ; les nombres réglés suivent ; la dernière vue se rouvre ; aucun champ en double', async ({ page }) => {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        await onglet(page);
        await enVue(page, 'Vue détaillée');
        await expect(page.locator('#depistage-constats-lus')).toBeHidden();
        // La page arrive en glissant : la place se lit une fois les animations finies.
        const place = () => page.locator('#suivi-depistage .vc-selecteur').evaluate(async (n) => {
            window.scrollTo(0, 0);
            await Promise.all(document.getAnimations().filter((a) => a.effect.getComputedTiming().endTime < 5000).map((a) => a.finished.catch(() => {})));
            return Math.round(n.getBoundingClientRect().top + window.scrollY);
        });
        const haut = await place();
        await choix(page, 'Vue concise').click();
        await enVue(page, 'Vue concise');
        expect(await place()).toBe(haut);
        await expect(choix(page, 'Vue concise')).toBeFocused();
        expect(await lire(page)).toEqual(PHRASES);
        expect(await champsVisibles(page)).toEqual(['v2-pref-grille-reference', 'v2-pref-rai', 'v2-pref-moyenne-groupe']);
        await expect(page.locator('#suivi-depistage .carte-pilier:visible')).toHaveCount(4);
        expect(await page.evaluate(() => { const ids = [...document.querySelectorAll('#suivi-depistage [id]')].map((n) => n.id); return ids.length - new Set(ids).size; })).toBe(0);
        for (const largeur of CAPTURES ? [1180, 820] : [820]) {
            await page.setViewportSize({ width: largeur, height: 900 });
            expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
            if (CAPTURES) for (const clair of [true, false]) {
                await page.addStyleTag({ content: '*, *::before { transition: none !important; } #bandeau-demo { display: none !important; }' });
                await page.evaluate((c) => document.body.classList.toggle('mode-clair', c), clair);
                await page.locator('#suivi-depistage').screenshot({ path: path.join(CAPTURES, `concise-${largeur}-${clair ? 'clair' : 'sombre'}.png`) });
            }
        }
        // Les cases de la vue concise sont les mêmes que celles de la vue détaillée, et s'enregistrent.
        await page.locator('#v2-pref-moyenne-groupe').check();
        await onglet(page);
        await enVue(page, 'Vue concise');
        await choix(page, 'Vue détaillée').click();
        await expect(page.locator('#v2-pref-moyenne-groupe')).toBeChecked();
        for (const [id, n] of [['v2-pref-fenetre-patterns', '4'], ['v2-constat-sans-trace', '1'], ['v2-constat-ecart', '1']]) { await page.locator('#' + id).fill(n); await page.locator('#' + id).press('Tab'); }
        await choix(page, 'Vue concise').click();
        expect(await lire(page)).toEqual([PHRASES[0], 'Sous le seuil minimal de réussite : 2 des 4 derniers résultats', 'Dernier résultat plus bas : d\'au moins 1 point que chacun des deux précédents',
            PHRASES[3], 'Aucune trace depuis 1 séance, malgré la présence']);
        expect(erreurs).toEqual([]);
    });

    test('« Par standards » : la grille s’efface, l’écart se dit en niveaux ; changer de groupe suit sur place', async ({ page }) => {
        await onglet(page);
        await choix(page, 'Vue concise').click();
        await choisirGroupe(page, 'GC_DEMO_STD');
        await expect(page.locator('#depistage-forces-defis')).toBeHidden();
        await expect.poll(async () => (await lire(page))[2]).toBe('Dernier niveau plus bas que chacun des deux précédents, cible par cible');
        expect(await champsVisibles(page)).toEqual(['v2-pref-rai', 'v2-pref-moyenne-groupe']);
        await choix(page, 'Vue détaillée').click();
        await expect(page.locator('#depistage-forces-defis')).toBeVisible();
        await choix(page, 'Vue concise').click();
        await choisirGroupe(page, 'GC_DEMO');
        await expect(page.locator('#depistage-forces-defis')).toBeVisible();
    });

    test('un lien vers un réglage : visible en vue concise, il y reste ; sinon la vue détaillée, pour cette fois', async ({ page }) => {
        await onglet(page);
        await choix(page, 'Vue concise').click();
        const lien = async (cible) => { await page.evaluate((c) => { window.afficherSousSection('suivi-liste'); window.ouvrirOutilsObservation(c || undefined); }, cible); await expect(page.locator('#suivi-depistage')).toBeVisible(); };
        for (const cible of ['v2-pref-grille-reference', 'v2-pref-rai']) {
            await lien(cible);
            await enVue(page, 'Vue concise');
            await expect(page.locator('#' + cible)).toBeInViewport();
        }
        for (const cible of ['v2-pref-solo', 'v2-pref-note-differee', '']) {
            await lien(cible);
            await enVue(page, 'Vue détaillée');
            if (cible) await expect(page.locator('#' + cible)).toBeInViewport();
            await onglet(page);
            await enVue(page, 'Vue concise');
        }
        await choisirGroupe(page, 'GC_DEMO_STD');
        await lien('v2-pref-grille-reference');
        await enVue(page, 'Vue détaillée');
        await expect(page.locator('#v2-pref-grille-reference')).toBeInViewport();
        // Un parcours cache le sélecteur et vise le menu de la grille : par l'onglet aussi, il doit être là.
        await page.evaluate(() => document.body.classList.add('parcours-actif'));
        await onglet(page);
        await expect(page.locator('#v2-pref-grille-reference')).toBeVisible();
        await choisirGroupe(page, 'GC_DEMO');
        await onglet(page);
        await expect(page.locator('#depistage-constats-lus')).toBeVisible();
        await expect(page.locator('#v2-pref-grille-reference')).toBeVisible();
    });
});
