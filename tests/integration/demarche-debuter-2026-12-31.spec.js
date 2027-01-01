import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { versLAccueil } from './harness/etapes.js';
import { explorerSeul } from './harness/entree-demo-de-banc.js';

// =======================================================================
// « DÉBUTER AVEC LUCIOLE », À L'ACCUEIL — 31 DÉCEMBRE 2026 (js/demarche-debuter.js)
// =======================================================================
// Ce que vit une personne qui ouvre Luciole pour la première fois, le drapeau des bancs éteint :
//   · son accueil s'ouvre sur cette démarche seule, quatre étapes ;
//   · chaque étape se fait par un geste (la démo, une démarche ajoutée, « Garder ces raccourcis », l'Aide ouverte), dans l'ordre
//     qu'elle veut ; ce qu'elle choisit là est ce que son accueil montre ;
//   · finie, la démarche se replie sous « Ton accueil est prêt » et offre de se retirer ;
//   · tout tient au rechargement.
// Contre-épreuve (31 déc. 2026) : `depart` rendu à « Construire une note » dans js/accueil-demarches.js → le premier essai rouge.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const ID = 'debuter-avec-luciole';

async function ouvrir(page, largeur = 1180, hauteur = 900) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));   // une première ouverture, vue comme une personne
    await page.setViewportSize({ width: largeur, height: hauteur });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await expect(page.locator('#aud')).toBeVisible();
    return erreurs;
}
const ecran = (page) => page.locator('#demarche-debuter-contenu');
const demarches = (page) => page.locator('#aud [data-demarche]').evaluateAll((n) => n.map((x) => x.dataset.demarche));
const range = (page) => page.evaluate(() => window.db.getSync('demarchesAccueil', null));
const etape = (page, id) => page.locator(`#aud [data-param="${ID}|${id}"]`).first();
const maillon = (page, rang) => ecran(page).locator('.vs-chaine .bc-etape').nth(rang);

test('un espace vide s’ouvre sur « Débuter avec Luciole », seule, et rien n’est fait', async ({ page }) => {
    const erreurs = await ouvrir(page);
    expect(await demarches(page)).toEqual([ID]);
    const bloc = page.locator(`#aud [data-demarche="${ID}"]`);
    await expect(bloc.locator('.aud-nom')).toHaveText('Débuter avec Luciole');
    await expect(bloc.locator('.aud-etape-titre')).toHaveText(['Voir Luciole en action', 'Choisir par quoi commencer', 'Choisir tes raccourcis', 'Savoir où trouver de l’aide']);
    await expect(bloc.locator('.aud-etape--faite')).toHaveCount(0);
    await expect(bloc.locator('.btn-principal')).toHaveText('Voir la démo');
    expect(await range(page)).toEqual({ version: 1, cartes: [ID] });
    expect(erreurs).toEqual([]);
});

test('les quatre étapes, par leurs gestes : l’accueil devient celui qu’on a composé', async ({ page }) => {
    const erreurs = await ouvrir(page);

    // Étape 2 d'abord : rien n'est bloquant.
    await etape(page, 'commencer').click();
    await expect(ecran(page).locator('.vs-titre')).toHaveText('Par quoi veux-tu commencer ?');
    const lignes = ecran(page).locator('.dd-ligne');
    await expect(lignes.first().locator('.dd-nom')).toHaveText('Construire une note');
    await expect(lignes.first()).toContainText('Choisis ta pratique de notation et vois la note qu’elle donne.');
    await expect(ecran(page).locator('.dd-nom', { hasText: 'Débuter avec Luciole' })).toHaveCount(0);
    await lignes.first().getByRole('button', { name: 'Ajouter Construire une note' }).click();
    await expect(lignes.first().getByRole('button', { name: 'Retirer Construire une note' })).toBeFocused();
    await expect(lignes.first()).toContainText('Sur ton accueil');
    await expect(maillon(page, 1)).toContainText('1 démarche ajoutée');
    await lignes.nth(2).getByRole('button').click();
    await lignes.nth(2).getByRole('button').click();   // ajoutée puis retirée
    expect((await range(page)).cartes).toEqual([ID, 'construire-une-note']);

    // Étape 3 : la banque de l'accueil, et le même rangement.
    await ecran(page).getByRole('button', { name: 'Étape suivante : choisir tes raccourcis' }).click();
    await expect(ecran(page).locator('.vs-titre')).toHaveText('Quels outils veux-tu sous la main ?');
    await expect(ecran(page).locator('.dd-puce[aria-pressed="true"] .dd-puce-nom')).toHaveText(['Annoter', 'Présences']);
    await ecran(page).locator('.dd-puce', { hasText: 'Grilles' }).click();
    await expect(ecran(page).locator('.dd-puce', { hasText: 'Grilles' })).toBeFocused();
    await ecran(page).locator('.dd-puce', { hasText: 'Présences' }).click();
    expect(await page.evaluate(() => window.db.getSync('outilsAccueil', null).cartes)).toEqual(['evaluations-annoter', 'conception-grille-criteres']);
    await ecran(page).getByRole('button', { name: 'Garder ces raccourcis' }).click();

    // Étape 4 : l'Aide ouverte la coche.
    await expect(ecran(page).locator('.vs-titre')).toHaveText('Où trouver de l’aide ?');
    await expect(ecran(page)).not.toContainText('communauté');   // rien n'en est dit tant que Grégoire n'a pas choisi la phrase
    await ecran(page).getByRole('button', { name: 'Ouvrir l’Aide' }).click();
    await expect(page.locator('#section-aide')).toBeVisible();

    // L'accueil : trois étapes faites, la démarche choisie dessous, les raccourcis choisis.
    await versLAccueil(page);
    expect(await demarches(page)).toEqual([ID, 'construire-une-note']);
    await expect(page.locator(`#aud [data-demarche="${ID}"] .aud-etape--faite`)).toHaveCount(3);
    await expect(page.locator(`#aud [data-demarche="${ID}"] .btn-principal`)).toHaveText('Voir la démo');
    await expect(page.locator('#auj-to .auj-to-case:not(.auj-to-case--recente) .auj-to-nom')).toHaveText(['Annoter', 'Grilles']);

    // Étape 1 : la démo, puis le retour.
    await etape(page, 'demo').click();
    await expect(ecran(page).locator('.vs-titre')).toHaveText('Un brillant auxiliaire');
    await expect(ecran(page)).toContainText(/le jugement est 100\s% biologique, c’est le tien !/);
    await ecran(page).getByRole('button', { name: 'Ouvrir la démo' }).click();
    await explorerSeul(page);
    await expect(page.locator('#section-suivi')).toBeVisible();   // la démo s'ouvre sur le suivi de son groupe
    expect(await page.evaluate(() => estEnModeDemo())).toBe(true);
    await versLAccueil(page);
    await expect(page.locator(`#aud [data-demarche="${ID}"]`)).toHaveCount(0);   // la démo garde son accueil
    await page.locator('#menu-demo-quitter').evaluate((b) => b.click());   // « Quitter la démo » : le même geste que la bande verte
    await expect.poll(() => page.evaluate(() => estEnModeDemo())).toBe(false);
    await expect(page.locator('#section-accueil')).toBeVisible();

    // Finie : repliée, « Ton accueil est prêt », et elle se retire.
    const bloc = page.locator(`#aud [data-demarche="${ID}"]`);
    await expect(bloc).toHaveClass(/aud-demarche--repliee/);
    await expect(bloc.locator('.aud-nom')).toHaveText('Ton accueil est prêt');
    expect(await range(page)).toEqual({ version: 1, cartes: [ID, 'construire-une-note'], debut: ['raccourcis', 'aide', 'demo'] });
    await page.evaluate(() => window.db.flush());
    await page.reload();
    await attendreApplication(page);
    await expect(bloc.locator('.aud-nom')).toHaveText('Ton accueil est prêt');
    await bloc.getByRole('button', { name: 'Retirer cette démarche' }).click();
    expect(await demarches(page)).toEqual(['construire-une-note']);
    expect(erreurs).toEqual([]);
});

test('« Te faire guider » lance le parcours « Découvrir » ; « Voir les parcours assistés » et « Envoyer un commentaire » ouvrent ce qu’ils disent', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await etape(page, 'commencer').click();
    await ecran(page).getByRole('button', { name: 'Voir les parcours assistés' }).click();
    await expect(page.locator('#panneau-assistance')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.DemarcheDebuter.aller('aide'));
    await ecran(page).getByRole('button', { name: 'Envoyer un commentaire' }).click();
    await expect(page.locator('#modalRapportBug')).toBeVisible();
    await page.locator('#modalRapportBug .modal-fermer').click();
    await expect(page.locator('#modalRapportBug')).toHaveCount(0);
    await page.evaluate(() => window.DemarcheDebuter.aller('demo'));
    await ecran(page).getByRole('button', { name: 'Suivre le parcours' }).click();
    await expect(page.locator('#parcours-bulle')).toBeVisible({ timeout: 30000 });
    expect(erreurs).toEqual([]);
});

for (const [largeur, hauteur, theme] of [[390, 844, 'sombre'], [820, 1180, 'clair'], [1180, 820, 'sombre']]) {
    test(`${largeur} px, mode ${theme} : rien ne déborde, chaque bouton fait 44 px`, async ({ page }) => {
        await ouvrir(page, largeur, hauteur);
        await page.evaluate((clair) => document.body.classList.toggle('mode-clair', clair), theme === 'clair');
        for (const id of ['demo', 'commencer', 'raccourcis', 'aide']) {
            await page.evaluate((e) => window.DemarcheDebuter.aller(e), id);
            await expect(ecran(page).locator('.vs-titre')).toBeVisible();
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${id} : débordement`).toBe(true);
            const petits = await ecran(page).locator('button').evaluateAll((bs) => bs.filter((b) => b.checkVisibility() && b.offsetHeight < 44).map((b) => b.textContent.trim()));
            expect(petits, id).toEqual([]);
        }
    });
}
