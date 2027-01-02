import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// LE TRI DES PARCOURS, TEL QU'IL EST LIVRÉ (1.320 ; décisions de Grégoire du 31 déc. 2026)
// =======================================================================
// Cinq parcours au panneau, numérotés de 1 à 5. Les cinq autres sont des EXEMPLES : « Voir un exemple », dans la démarche
// qui les remplace, joue leur « Je regarde » dans la démonstration ; la fiche d'aide « Mettre tes données à l'abri » lance
// la visite du menu « Codex ». Les exemples se suivent : celui à qui il manque le précédent le dit et l'offre.
// Les bancs d'avant, eux, rouvrent le jeu des dix (harness/dix-parcours.js). Aucun nom réel.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const CINQ = ['Découvrir', 'Monter ton cours', 'Lire ta classe et intervenir', 'Viser le niveau suivant', 'Suivre ton groupe par cibles', 'Choisir ta pratique de notation'];
const bulle = (page) => page.locator('#parcours-bulle');
const dialogue = (page) => page.locator('#overlay-ui-dialogue');

async function ouvrir(page) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: 1180, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(indexHtml);
    await attendreApplication(page);
    return erreurs;
}

async function ajouterLaDemarche(page, id) {
    await page.evaluate(() => window.afficherSection('accueil'));
    await page.locator('[data-to="reglage"]').click();
    await page.locator(`.aud-puce[data-param="${id}"]`).click();
    await page.locator('[data-to="reglage"]').click();
}

test('le panneau : les cinq parcours du tri et « Viser le niveau suivant » (1.324), de 1 à 6, et rien « à venir »', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await page.evaluate(() => document.getElementById('btn-assistance-menu').click());
    await expect(page.locator('.assistance-parcours-titre')).toHaveText(CINQ);
    await expect(page.locator('.assistance-parcours-item .assistance-pastille')).toHaveText(['1', '2', '3', '4', '5', '6']);
    await expect(page.locator('#assistance-menu-rang')).toHaveText('1 sur 6');
    await expect(page.locator('#assistance-a-venir')).toHaveCount(0);
    await expect(page.locator('#assistance-demo-neuf')).toBeVisible();
    expect(erreurs).toEqual([]);
});

test('« Voir un exemple », dans « Mettre ta classe en place » : la démonstration s\'ouvre et l\'exemple se nomme', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await ajouterLaDemarche(page, 'mettre-ta-classe-en-place');
    const bouton = page.locator('[data-demarche="mettre-ta-classe-en-place"] .aud-exemple');
    await expect(bouton).toHaveText('Voir un exemple');
    await bouton.click();
    await expect(bulle(page)).toBeVisible({ timeout: 20000 });   // la démonstration se charge d'abord
    await expect(bulle(page).locator('.parcours-bulle-identite')).toHaveText(/^Exemple · Mettre ta classe en place$/);
    expect(await page.evaluate(() => estEnModeDemo())).toBe(true);
    expect(erreurs).toEqual([]);
});

test('un exemple à qui il manque le précédent le dit et l\'offre ; on remonte jusqu\'au premier', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await ajouterLaDemarche(page, 'recevoir-les-productions');
    await page.locator('[data-demarche="recevoir-les-productions"] .aud-exemple').click();
    await expect(dialogue(page)).toContainText('Regarde d\'abord l\'exemple de «\u00a0Préparer une production\u00a0»');
    await dialogue(page).getByRole('button', { name: 'Voir cet exemple' }).click();
    await expect(dialogue(page)).toContainText('Regarde d\'abord l\'exemple de «\u00a0Mettre ta classe en place\u00a0»');
    await dialogue(page).getByRole('button', { name: 'Voir cet exemple' }).click();
    await expect(bulle(page).locator('.parcours-bulle-identite')).toHaveText(/^Exemple · Mettre ta classe en place$/);
    expect(erreurs).toEqual([]);
});

test('« Annuler » ne lance rien et n\'ouvre pas la démonstration', async ({ page }) => {
    await ouvrir(page);
    await ajouterLaDemarche(page, 'construire-une-grille');
    await page.locator('[data-demarche="construire-une-grille"] .aud-exemple').click();
    await dialogue(page).getByRole('button', { name: 'Annuler' }).click();
    await expect(bulle(page)).toHaveCount(0);
    expect(await page.evaluate(() => estEnModeDemo())).toBe(false);
});

test('la fiche d\'aide « Mettre tes données à l\'abri » lance la visite du menu « Codex »', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await page.evaluate(() => window.Assistance.voirExemple('donnees'));
    await expect(bulle(page)).toBeVisible();
    await expect(bulle(page).locator('.parcours-bulle-identite')).toHaveText(/^Exemple · Mettre tes données à l'abri$/);
    await expect(page.locator('#aide-donnees-abri-visite')).toHaveAttribute('data-action', 'Assistance.voirExemple');
    expect(erreurs).toEqual([]);
});

test('le modèle d\'un parcours gardé, refusé : le refus porte le bouton de l\'exemple à voir d\'abord', async ({ page }) => {
    await ouvrir(page);
    await page.evaluate(() => document.getElementById('btn-assistance-menu').click());
    const carte = page.locator('#panneau-assistance [data-parcours="monter"]');
    await carte.locator('.assistance-modele-bouton').click();
    await expect(carte.locator('.assistance-parcours-refus')).toHaveText("Regarde d'abord l'exemple de « Préparer une production » : ce modèle place sa production dans ta carte.");
    await expect(carte.locator('.assistance-refus-suite')).toHaveText('Voir cet exemple');
});

test('« Construire une note » : sous les trois familles, le bouton ouvre le panneau devant « Choisir ta pratique de notation »', async ({ page }) => {
    await ouvrir(page);
    await ajouterLaDemarche(page, 'construire-une-note');
    await page.locator('[data-demarche="construire-une-note"] .aud-etape').first().getByRole('button').click();
    await page.locator('#vs-liste').fill('9990001, Albatros, Ada\n9990002, Baobab, Boréal');
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    await page.evaluate(() => window.VueSimple.aller('pratique'));
    const lien = page.locator('#simple-pratique-contenu [data-action="Assistance.voirParcours"]');
    await expect(lien).toHaveText('Voir le parcours « Choisir ta pratique de notation »');
    await lien.click();
    await expect(page.locator('#panneau-assistance [data-parcours="pratique"]')).toHaveClass(/assistance-parcours-item--suggere/);
    await expect(page.locator('#parcours-bulle')).toHaveCount(0);
});

test('« Automatiser tes commentaires » est une démarche : ses deux étapes, son exemple, et son guide qui dit ce qui manque', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await ajouterLaDemarche(page, 'automatiser-tes-commentaires');
    const fiche = page.locator('[data-demarche="automatiser-tes-commentaires"]');
    await expect(fiche.locator('.aud-nom')).toHaveText('Automatiser tes commentaires');
    await expect(fiche.locator('.aud-etape')).toHaveCount(2);
    await expect(fiche.locator('.aud-etape').first()).toContainText('Ton critère algorithmique');
    await expect(fiche.locator('.aud-exemple')).toHaveText('Voir un exemple');
    // Sans production ni grille, le guide ne part pas : il renvoie à la démarche qui les donne (et non à un parcours retiré).
    await fiche.locator('.aud-etape [data-action="AccueilDemarches.ouvrir"]').first().click();
    await expect(page.locator('body')).toContainText('Commence par la démarche « Préparer une production »');
    await expect(bulle(page)).toBeHidden();
    // Un critère algorithmique dans une grille : la première étape est faite, lue dans les données.
    await page.evaluate(async () => {
        await modifierEtAnnoncer(cle('grillesTemplates'), () => [{ id: 'G_BANC', nom: 'Grille du banc', criteres: [{ id: 'C1', nom: 'Français écrit', type: 'algorithmique' }] }], []);
        window.afficherSection('accueil');
    });
    await expect(fiche.locator('.aud-etape').first()).toHaveClass(/aud-etape--faite/);
    expect(erreurs).toEqual([]);
});

test('« Rendre tes rétroactions » est la quatrième étape de « Recevoir les productions », avec son exemple', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await ajouterLaDemarche(page, 'recevoir-les-productions');
    const fiche = page.locator('[data-demarche="recevoir-les-productions"]');
    await expect(fiche.locator('.aud-etape')).toHaveCount(4);
    await expect(fiche.locator('.aud-etape').nth(3)).toContainText('Rendre tes rétroactions');
    await expect(fiche.locator('.aud-exemple')).toHaveText('Voir un exemple');
    expect(erreurs).toEqual([]);
});
