import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #1381 — LABO › OBSERVATION PASSE À LA FIN DE SUIVI, SOUS LE NOM « DÉPISTAGE » (1.288, lot D) — DANS LA VRAIE PAGE, PAR LE GESTE.
// Décision de Grégoire, 23 déc. 2026, 8 h 36 et 8 h 37. Consigne : plans de travail/CONSIGNE-2026-12-22-premiers-pas.md, lot D, § D4.
//
//   1. la page s'ouvre depuis Suivi, par son onglet, le dernier ; elle a quitté Labo, qui s'ouvre sur « Animation » ;
//   2. chaque lien y mène : « Régler le dépistage » (Suivi du groupe), le lien de la grille de dépistage, « Guides
//      pédagogiques » (accueil) ;
//   3. un réglage changé s'y enregistre : il tient après un rechargement ;
//   4. à 820 px (iPad en portrait) et à 1180 px : les sept sous-onglets de Suivi tiennent sur une ligne, sans défilement.
//
// CAPTURES_1381=<dossier> écrit les captures pour Grégoire (1180 et 820 px, clair et sombre).
// ⚠ Stockage vidé UNE fois, avant le reload (pas en addInitScript : il se rejouerait au reload).

const CAPTURES = process.env.CAPTURES_1381;

async function ouvrir(page, largeur, hauteur) {
    page.on('dialog', (d) => d.dismiss());
    await page.setViewportSize({ width: largeur, height: hauteur });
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
    await page.evaluate(async () => {
        await window.activerModeDemo();
        await new Promise((r) => setTimeout(r, 1500));
    });
}

const sousOnglets = (page) => page.locator('#sous-navigation button').allTextContents();
const PAGE = '#suivi-depistage';
const ONGLET = '#sous-navigation button[data-sous-onglet="suivi-depistage"]';

test('#1381 · la page s’ouvre depuis Suivi, la dernière ; elle a quitté Labo', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    const consoleErreurs = [];
    page.on('console', (m) => { if (m.type() === 'error' && /ID inconnu|introuvable/.test(m.text())) consoleErreurs.push(m.text()); });
    await ouvrir(page, 1180, 900);

    await page.locator('[data-onglet="suivi"]').first().click();
    expect(await sousOnglets(page)).toEqual(['Groupe', 'Étudiant·es', 'Présences', 'Profils', 'Interventions', 'Dépistage', 'Cheminement']);   // ↻ 1er janv. 2027 : « Cheminement » vient de Labo ; « Services d’aide » n’y est que sur un service
    await expect(page.locator(PAGE)).toBeHidden();
    await page.locator(ONGLET).click();
    await expect(page.locator(PAGE)).toBeVisible();
    await expect(page.locator(ONGLET)).toHaveClass(/actif/);
    expect(await page.evaluate(() => document.getElementById('suivi-depistage').parentElement.id)).toBe('section-suivi');
    // Le contenu a suivi, et il est initialisé : le menu des grilles porte les grilles de la démo.
    await expect(page.locator('#v2-pref-grille-reference')).toBeVisible();
    await expect.poll(() => page.locator('#v2-pref-grille-reference option').count()).toBeGreaterThan(1);
    await expect(page.locator(`${PAGE} h2.titre-page-masque`)).toHaveText('Dépistage');
    // L'infobulle de l'onglet : sa clé (le texte validé par Grégoire est tenu mot pour mot par la sentinelle Vitest).
    await expect(page.locator(ONGLET)).toHaveAttribute('data-tooltip', 'nav-suivi-depistage');

    // ↻ 27 déc. 2026 (onglet Animation) : Labo a quatre sous-onglets, « Exploration » d'abord, et c'est elle qui s'ouvre.
    await page.locator('[data-onglet="labo"]').first().click();
    expect(await sousOnglets(page)).toEqual(['Comparaison', 'Études', 'Bilan']);   // ↻ 1er janv. 2027 : « Cheminement » est passé dans Suivi
    await expect(page.locator('#labo-comparateur')).toBeVisible();
    await expect(page.locator(PAGE)).toBeHidden();
    // L'ancien identifiant est parti avec la page (aucun alias), et la navigation le refuse.
    expect(await page.evaluate(() => !!document.getElementById('labo-accompagnement'))).toBe(false);

    expect(consoleErreurs).toEqual([]);
    expect(erreurs).toEqual([]);
});

test('#1381 · chaque lien mène à la page', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await ouvrir(page, 1180, 900);
    const arrivee = async (quoi) => {
        await expect(page.locator(PAGE), quoi).toBeVisible();
        await expect(page.locator(ONGLET), quoi).toHaveClass(/actif/);
        expect(await page.evaluate(() => [...document.querySelectorAll('.navigation-principale button.actif')].map((b) => b.dataset.onglet)), quoi).toContain('suivi');
    };
    const repartir = async () => {
        await page.evaluate(() => { afficherSection('evaluations'); });
        await expect(page.locator(PAGE)).toBeHidden();
    };

    // 1. Suivi du groupe : « Régler le dépistage ».
    await page.evaluate(() => { afficherSection('suivi'); afficherSousSection('suivi-groupe'); });
    const lien = page.locator('#suivi-groupe [data-action="ouvrirOutilsObservation"]');
    await expect(lien).toHaveText('Régler le dépistage');
    await expect(lien).toHaveAttribute('title', /Suivi › Dépistage/);
    await lien.click();
    await arrivee('le lien du Suivi du groupe');

    // 2. Le lien de la grille de dépistage (même chemin, jusqu'au menu).
    await repartir();
    await page.evaluate(() => ouvrirReferenceSoloAccompagnement());
    await arrivee('le lien de la grille de dépistage');
    await expect(page.locator('#v2-pref-grille-reference')).toBeInViewport();

    // 3. L'accueil : « Guides pédagogiques ».
    await repartir();
    await page.evaluate(() => { afficherSection('accueil'); });
    const guides = page.locator('[data-action="naviguerAccueilCarte"][data-param="suivi|suivi-depistage"]');
    await expect(guides).toHaveText('Guides pédagogiques');
    await guides.click();
    await arrivee('le lien « Guides pédagogiques » de l’accueil');

    expect(erreurs).toEqual([]);
});

test('#1381 · un réglage changé sur la page s’enregistre et tient après un rechargement', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await ouvrir(page, 1180, 900);
    const aller = async () => {
        await page.evaluate(() => { afficherSection('suivi'); });
        await page.locator(ONGLET).click();
        await expect(page.locator(PAGE)).toBeVisible();
        // initialiserPreferencesV2 part 100 ms après l'affichage : le menu des grilles, qu'elle remplit, dit qu'elle a tourné.
        await expect.poll(() => page.locator('#v2-pref-grille-reference option').count()).toBeGreaterThan(1);
    };
    await aller();
    const ecritAvant = await page.evaluate(() => JSON.stringify(window.db.getSync('seuilsInterpretation', null)));
    const champ = page.locator('#v2-seuil-fragile');
    const avant = Number(await champ.inputValue());
    const apres = avant - 3;
    await champ.fill(String(apres));
    await champ.dispatchEvent('change');
    await expect.poll(() => page.evaluate(() => JSON.stringify(window.db.getSync('seuilsInterpretation', null))), { message: 'le seuil changé est écrit' }).not.toBe(ecritAvant);
    const note = page.locator('#v2-pref-note-differee');
    const cochee = await note.isChecked();
    await note.click();

    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await aller();
    await expect(page.locator('#v2-seuil-fragile')).toHaveValue(String(apres));
    expect(await page.locator('#v2-pref-note-differee').isChecked()).toBe(!cochee);
    expect(erreurs).toEqual([]);
});

for (const largeur of [820, 1180]) {
    test(`#1381 · à ${largeur} px : les sept sous-onglets de Suivi sur une ligne, la page ne défile pas de côté`, async ({ page }) => {
        test.setTimeout(180000);
        await ouvrir(page, largeur, largeur === 820 ? 1180 : 900);
        await page.evaluate(() => { afficherSection('suivi'); });
        await page.locator(ONGLET).click();
        await expect(page.locator(PAGE)).toBeVisible();
        const mesure = await page.evaluate(() => {
            const boutons = [...document.querySelectorAll('#sous-navigation button')].map((b) => b.getBoundingClientRect());
            const barre = document.getElementById('sous-navigation');
            return {
                nombre: boutons.length,
                lignes: new Set(boutons.map((r) => Math.round(r.top))).size,
                gauche: Math.round(Math.min(...boutons.map((r) => r.left))),
                droite: Math.round(Math.max(...boutons.map((r) => r.right))),
                largeurBoutons: Math.round(boutons.reduce((t, r) => t + r.width, 0)),
                barreDefile: barre.scrollWidth > barre.clientWidth + 1,
                pageDefile: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
                fenetre: window.innerWidth
            };
        });
        // eslint-disable-next-line no-console
        console.warn(`[#1381] ${largeur} px :`, JSON.stringify(mesure));
        expect(mesure.nombre).toBe(7);
        expect(mesure.lignes, 'une seule ligne d’onglets').toBe(1);
        expect(mesure.gauche, 'le premier onglet reste dans la fenêtre').toBeGreaterThanOrEqual(0);
        expect(mesure.droite, 'le dernier onglet reste dans la fenêtre').toBeLessThanOrEqual(largeur);
        expect(mesure.barreDefile, 'la barre ne défile pas').toBe(false);
        expect(mesure.pageDefile, 'la page ne défile pas de côté').toBe(false);
    });
}

// ─── Captures pour Grégoire (CAPTURES_1381=<dossier>) ─────────────────────────────────────
for (const largeur of [1180, 820]) {
    for (const clair of [true, false]) {
        test(`captures · ${largeur} px, ${clair ? 'clair' : 'sombre'}`, async ({ page }) => {
            test.skip(!CAPTURES, 'CAPTURES_1381 non défini');
            test.setTimeout(180000);
            await ouvrir(page, largeur, largeur === 820 ? 1180 : 900);
            await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c); }, clair);
            const suffixe = `${largeur}-${clair ? 'clair' : 'sombre'}`;
            await page.evaluate(() => { afficherSection('suivi'); });
            await page.locator(ONGLET).click();
            await expect(page.locator(PAGE)).toBeVisible();
            await expect.poll(() => page.locator('#v2-pref-grille-reference option').count()).toBeGreaterThan(1);
            await page.screenshot({ path: path.join(CAPTURES, `suivi-depistage-${suffixe}.png`) });
            await page.evaluate(() => { afficherSection('suivi'); afficherSousSection('suivi-groupe'); });
            await expect(page.locator('#suivi-groupe [data-action="ouvrirOutilsObservation"]')).toBeVisible();
            await page.screenshot({ path: path.join(CAPTURES, `suivi-groupe-${suffixe}.png`) });
            await page.evaluate(() => { afficherSection('labo'); });
            await expect(page.locator('#labo-comparateur')).toBeVisible();
            await page.screenshot({ path: path.join(CAPTURES, `labo-${suffixe}.png`) });
        });
    }
}
