import { expect } from '@playwright/test';

/**
 * LES ÉTAPES DE LA DÉMARCHE « Construire une note » (accueil unique, 30 déc. 2026), par les gestes d'une personne.
 * Avant, les quatre écrans allégés avaient leur barre, celle de la vue simple. On y va maintenant de deux façons : par la
 * démarche de l'accueil, ou, depuis une étape, par la chaîne posée en haut de son écran.
 */
const ETAPES = ['classe', 'pratique', 'resultats', 'note'];

/** Le bouton (ou le maillon, quand la démarche est repliée) d'une étape, à l'accueil. */
export const boutonDeLEtape = (page, etape) => page.locator(`#aud [data-param="construire-une-note|${etape}"]`).first();

/** L'accueil, par la barre du haut. */
export async function versLAccueil(page) {
    const onglet = page.locator('.navigation-principale button[data-onglet="accueil"]');
    if (await onglet.isVisible()) await onglet.click();
    else {   // écran étroit : la liste des sections remplace la barre
        await page.locator('#entete-section-bouton').click();
        await page.locator('#entete-sections-liste [data-param="accueil"]').click();
    }
    await expect(page.locator('#section-accueil')).toBeVisible();
}

/** Ouvre une étape : par la chaîne si un écran allégé est affiché, par l'accueil sinon. La démarche y est ajoutée si elle n'y est pas. */
export async function versLEtape(page, etape) {
    if (etape === 'accueil') { await versLAccueil(page); return; }
    const chaine = page.locator('.section-vue-simple.active .vs-chaine .bc-etape');
    if (await chaine.count()) await chaine.nth(ETAPES.indexOf(etape)).click();
    else {
        if (!await page.locator('#section-accueil').isVisible()) await versLAccueil(page);
        if (!await page.locator('#aud').count()) await page.evaluate(() => window.AccueilDemarches.basculer('construire-une-note'));
        await boutonDeLEtape(page, etape).click();
    }
    // ↻ 30 déc. 2026 : une étape rouvre la dernière vue choisie. Les bancs qui passent ici jugent la vue concise.
    const concise = page.locator('.sous-section.active > .vc-tete .vc-choix[aria-pressed="false"]');
    await expect(page.locator(`#section-simple-${etape}`).or(concise).locator('visible=true').first()).toBeVisible();
    if (await concise.isVisible()) await concise.click();
    await expect(page.locator(`#section-simple-${etape}`)).toBeVisible();
}
