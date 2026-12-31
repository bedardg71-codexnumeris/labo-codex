import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// Bouton « Soutenir Labo Codex » dans l'entête (consigne-bouton-soutien.md) :
// présence du bouton, ouverture de la modale, contenu/liens conformes, a11y
// (focus déplacé, Échap ferme, clic arrière-plan ferme).

const patternsAttendus = [
    /version\.json.*access control/i,
    /Cross origin requests are only supported/i,
    /Not allowed to load local resource.*\.(svg|png)/i
];
const estErreurAttendue = (msg) => patternsAttendus.some((re) => re.test(msg));

function brancherErreurs(page, erreurs) {
    page.on('pageerror', (e) => {
        const m = `pageerror: ${e.message}`;
        if (!estErreurAttendue(m)) erreurs.push(m);
    });
    page.on('console', (msg) => {
        if (msg.type() === 'error') {
            const m = `console.error: ${msg.text()}`;
            if (!estErreurAttendue(m)) erreurs.push(m);
        }
    });
}

test('bouton Soutenir : ouvre la modale avec le bon contenu + liens', async ({ page }) => {
    const erreurs = [];
    brancherErreurs(page, erreurs);
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);

    // ↻ « L'en-tête épuré » (7 nov. 2026) : une ligne du menu à trois traits, juste après « Signaler »,
    // en icône masquée teintée (.ico-coeur), pas un <img>.
    await page.locator('#entete-menu-bouton').click();
    const bouton = page.locator('#entete-menu-panneau button[data-action="ouvrirModalSoutien"]');
    await expect(bouton).toHaveCount(1);
    await expect(bouton.locator('span.ico-coeur')).toHaveCount(1);
    const positionOk = await page.evaluate(() => {
        const btn = document.querySelector('#entete-menu-panneau button[data-action="ouvrirModalSoutien"]');
        const prev = btn && btn.previousElementSibling;
        return !!(prev && prev.getAttribute('data-action') === 'ouvrirModalRapportBug');
    });
    expect(positionOk).toBe(true); // précédé du bouton bug

    await bouton.click();

    const modal = page.locator('#modalSoutien');
    await expect(modal).toHaveClass(/\bactif\b/);
    await expect(page.locator('#modalSoutien-titre')).toHaveText('Soutenir Luciole');

    // Les trois blocs (refonte #815, 10 sept. 2026 : « S'impliquer dans la
    // communauté » et « Soutenir financièrement » sont devenus « Avec ton temps »
    // et « Avec tes moyens » ; « Nous écrire » a perdu son titre pour un pied).
    await expect(modal).toContainText('Avec ton temps');
    await expect(modal).toContainText('Avec tes moyens');
    await expect(modal).toContainText('Voici plusieurs façons de contribuer');
    await expect(modal).toContainText('Offrir un abonnement de soutien'); // item ajouté (révision)

    // ↻ 30 déc. 2026 : le blogue en premier, avec son logo et le texte de Grégoire.
    const blogue = modal.locator('.soutien-bloc').first();
    await expect(blogue.locator('.soutien-bloc-titre')).toHaveText('Le blogue Codex Numeris');
    await expect(blogue).toContainText('Réfléchir, expérimenter, partager.');
    await expect(blogue).toContainText('documente et partage ses expérimentations, en classe et avec l\'outil qu\'il a créé');
    await expect(blogue).toContainText('Il travaille sur le projet Luciole depuis l\'hiver 2024.');
    await expect.poll(() => blogue.locator('img').evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);

    // Trois blocs cadrés, et deux colonnes qui les portent.
    await expect(modal.locator('.soutien-bloc')).toHaveCount(3);
    await expect(modal.locator('.soutien-colonne')).toHaveCount(2);

    // Le bleu ne sert plus qu'aux liens : aucun titre de bloc n'est un lien.
    await expect(modal.locator('.soutien-bloc-titre a')).toHaveCount(0);

    // 8 déc. 2026 : la communauté de pratique (AQPC) est retirée ; elle sera renommée cet hiver.
    await expect(modal.locator('a[href*="cop-labocodex"]')).toHaveCount(0);

    // Liens du portail Codex Numeris câblés (révision) — destinations exactes + rel.
    for (const href of [
        'https://codexnumeris.org',
        'https://codexnumeris.org/apropos/',
        'https://codexnumeris.org/#/portal/signup/free',
        'https://codexnumeris.org/#/portal/signup/68d7cf7691267900011c2b4c/yearly',
        'https://codexnumeris.org/#/portal/gift',
        'https://codexnumeris.org/#/portal/support'
    ]) {
        const lien = modal.locator(`a[href="${href}"]`);
        await expect(lien).toHaveCount(1);
        await expect(lien).toHaveAttribute('rel', 'noopener noreferrer');
        await expect(lien).toHaveAttribute('target', '_blank');
    }

    // Contact : le pied de la modale, avec un lien mailto.
    await expect(modal).toContainText('demande de présentation');
    const mailto = modal.locator('a[href="mailto:labo@codexnumeris.org"]');
    await expect(mailto).toHaveCount(1);
    await expect(mailto).toHaveText('labo@codexnumeris.org');

    // Focus déplacé dans la modale (bouton de fermeture).
    const focusDansModale = await page.evaluate(() => {
        const m = document.getElementById('modalSoutien');
        return !!(m && document.activeElement && m.contains(document.activeElement));
    });
    expect(focusDansModale).toBe(true);

    expect(erreurs, `Erreurs console : ${erreurs.join(' | ')}`).toEqual([]);
});

test('modale Soutien : Échap et clic sur l\'arrière-plan ferment', async ({ page }) => {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);

    // Échap.
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#entete-menu-panneau button[data-action="ouvrirModalSoutien"]').click();
    await expect(page.locator('#modalSoutien')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('#modalSoutien')).toHaveCount(0);

    // Clic sur l'arrière-plan (l'overlay lui-même, pas le contenu).
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#entete-menu-panneau button[data-action="ouvrirModalSoutien"]').click();
    await expect(page.locator('#modalSoutien')).toHaveCount(1);
    await page.locator('#modalSoutien').click({ position: { x: 8, y: 8 } });
    await expect(page.locator('#modalSoutien')).toHaveCount(0);
});
