import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #439 — LES DEUX GUIDES MANQUANTS (lot D de la 1.301, 24 déc. 2026) — DANS LA VRAIE PAGE, PAR LE GESTE.
// La sentinelle Vitest (tests/unit/sentinelle-439-guides-manquants.test.js) tient les mots ; ici, les portes :
//   1. Conception › Pratiques : le bouton « Cadre réglementaire » ouvre le guide, ses quatre pages se suivent
//      (flèches, puces, clavier), « Terminer » le ferme et rend le focus au bouton ;
//   2. le glossaire : la fiche « Enseignement explicite (5 phases) » porte « Ouvrir le guide », qui ouvre le guide ;
//   3. à 820 et à 1180 px, en clair et en sombre : le panneau tient dans l'écran et son texte ne déborde pas.
//
// CAPTURES_439=<dossier> écrit les captures pour Grégoire. Démo seulement.

const CAPTURES = process.env.CAPTURES_439;
const PANNEAU = '#guide-pedagogique-panel';

async function ouvrir(page, largeur, hauteur) {
    page.on('dialog', (d) => d.dismiss());
    await page.setViewportSize({ width: largeur, height: hauteur });
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        await window.activerModeDemo();
        await new Promise((r) => setTimeout(r, 1500));
    });
}

async function allerAPratiques(page) {
    await page.locator('[data-onglet="conception"]').first().click();
    await page.locator('#sous-navigation button[data-sous-onglet="conception-pratiques-notation"]').click();
    await expect(page.locator('#conception-pratiques-notation')).toBeVisible();
}

test('#439 · Conception › Pratiques : « Cadre réglementaire » ouvre le guide, quatre pages, « Terminer » le ferme', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await ouvrir(page, 1180, 900);
    await allerAPratiques(page);

    const bouton = page.locator('#conception-pratiques-notation [data-action="ouvrirGuidePedagogique"]');
    await expect(bouton).toHaveCount(1);
    await expect(bouton).toHaveText(/Cadre réglementaire/);
    // Ouvert au CLAVIER : le retour du focus, jugé plus bas, sert à qui navigue ainsi. Sous Safari du Mac, un clic de
    // souris ne donne pas le focus à un bouton : il n'y a alors rien à rendre (rouge au verdict du 26 déc. 2026).
    await bouton.focus();
    await page.keyboard.press('Enter');

    const panneau = page.locator(PANNEAU);
    await expect(panneau).toBeVisible();
    await expect(panneau.locator('.guide-pedagogique-surtitre')).toHaveText('Cadre réglementaire (RREC)');
    await expect(panneau.locator('.guide-pedagogique-titre')).toHaveText('Une pratique alternative, et pourquoi le cadre légal compte d’emblée');
    await expect(panneau.locator('.guide-pedagogique-page-num')).toHaveText('Page 1 / 4');
    await expect(panneau.locator('.guide-pedagogique-dot')).toHaveCount(4);
    await expect(panneau.locator('.guide-pedagogique-prec')).toBeDisabled();

    // Flèche, clavier, puce.
    await panneau.locator('.guide-pedagogique-suiv').click();
    await expect(panneau.locator('.guide-pedagogique-titre')).toHaveText('Ce que le RREC exige (et ce qu’il n’exige pas)');
    await expect(panneau.locator('.guide-pedagogique-corps')).toContainText('La note traduisant l\'atteinte minimale des objectifs d\'un cours est de 60');
    await page.keyboard.press('ArrowRight');
    await expect(panneau.locator('.guide-pedagogique-titre')).toHaveText('Comment Luciole te cadre (et où s’arrête son rôle)');
    await expect(panneau.locator('.guide-pedagogique-corps')).toContainText('L\'application cadre, elle ne certifie pas.');
    await panneau.locator('.guide-pedagogique-dot').nth(3).click();
    await expect(panneau.locator('.guide-pedagogique-page-num')).toHaveText('Page 4 / 4');
    await expect(panneau.locator('.guide-pedagogique-suiv')).toHaveText('Terminer');

    await panneau.locator('.guide-pedagogique-suiv').click();
    await expect(panneau).toBeHidden();
    await expect(bouton).toBeFocused();
    expect(erreurs).toEqual([]);
});

test('#439 · le glossaire : la fiche « Enseignement explicite (5 phases) » ouvre le guide', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await ouvrir(page, 1180, 900);

    // Aide › Référence, le glossaire ouvert sur la fiche du terme (le trajet d'« En savoir plus »).
    await page.evaluate(() => window.accompagnement.afficherTerme('enseignement-explicite-5-phases'));
    const fiche = page.locator('#glossaire-enseignement-explicite-5-phases');
    await expect(fiche).toBeVisible();
    const porte = fiche.locator('.glossaire-fiche-guide [data-action="ouvrirGuidePedagogique"][data-param="enseignement-explicite"]');
    await expect(porte).toBeVisible();
    await expect(porte).toHaveText('Ouvrir le guide');
    await porte.click();

    const panneau = page.locator(PANNEAU);
    await expect(panneau).toBeVisible();
    await expect(panneau.locator('.guide-pedagogique-surtitre')).toHaveText('Guide Enseignement explicite');
    await expect(panneau.locator('.guide-pedagogique-titre')).toHaveText('Qu’est-ce que l’enseignement explicite ?');
    await panneau.locator('.guide-pedagogique-suiv').click();
    for (const etape of ['1. Ouverture', '2. Modélisation', '3. Pratique guidée', '4. Pratique autonome', '5. Clôture']) {
        await expect(panneau.locator('.guide-pedagogique-corps h4', { hasText: etape })).toHaveCount(1);
    }
    await page.keyboard.press('Escape');
    await expect(panneau).toBeHidden();
    expect(erreurs).toEqual([]);
});

for (const [largeur, hauteur] of [[1180, 820], [820, 1180]]) {
    for (const clair of [true, false]) {
        test(`#439 · le panneau tient à ${largeur} px, ${clair ? 'clair' : 'sombre'} (huit pages)`, async ({ page }) => {
            test.setTimeout(180000);
            await ouvrir(page, largeur, hauteur);
            await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c); }, clair);
            const suffixe = `${largeur}-${clair ? 'clair' : 'sombre'}`;
            for (const id of ['pan-rrec', 'enseignement-explicite']) {
                await page.evaluate((i) => window.ouvrirGuidePedagogique(i), id);
                const panneau = page.locator(PANNEAU);
                await expect(panneau).toBeVisible();
                for (let n = 1; n <= 4; n++) {
                    await expect(panneau.locator('.guide-pedagogique-page-num')).toHaveText(`Page ${n} / 4`);
                    const mesure = await panneau.locator('.guide-pedagogique-contenu').evaluate((el) => {
                        const r = el.getBoundingClientRect();
                        const corps = el.querySelector('.guide-pedagogique-corps');
                        return { gauche: r.left, droite: r.right, haut: r.top, bas: r.bottom, debordeEnLargeur: corps.scrollWidth > corps.clientWidth + 1 };
                    });
                    expect(mesure.gauche, `${id} p. ${n}`).toBeGreaterThanOrEqual(0);
                    expect(mesure.droite, `${id} p. ${n}`).toBeLessThanOrEqual(largeur);
                    expect(mesure.haut, `${id} p. ${n}`).toBeGreaterThanOrEqual(0);
                    expect(mesure.bas, `${id} p. ${n}`).toBeLessThanOrEqual(hauteur);
                    expect(mesure.debordeEnLargeur, `${id} p. ${n} déborde en largeur`).toBe(false);
                    if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, `${id}-p${n}-${suffixe}.png`) });
                    if (n < 4) await panneau.locator('.guide-pedagogique-suiv').click();
                }
                await page.evaluate(() => window.fermerGuidePedagogique());
                await expect(panneau).toBeHidden();
            }
            if (CAPTURES && largeur === 1180) {
                await allerAPratiques(page);
                // Capture seulement : on attend la fin du fondu d'entrée (une condition, pas un délai).
                await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => null))));
                await page.screenshot({ path: path.join(CAPTURES, `pratiques-bouton-${suffixe}.png`) });
            }
        });
    }
}
