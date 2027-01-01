import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { versLEtape, versLAccueil } from './harness/etapes.js';
import { explorerSeul } from './harness/entree-demo-de-banc.js';
import { repondreEtCreer } from './harness/questions-de-la-pratique.js';

// =======================================================================
// « VUE CONCISE » / « VUE DÉTAILLÉE » — 30 DÉCEMBRE 2026 (accueil unique)
// =======================================================================
// Règle de Grégoire (29 déc. 2026, 23 h 01 à 23 h 11) : un écran qui a deux vues porte un sélecteur en haut, à la même place
// dans les deux, par où qu'on entre ; il rouvre la dernière vue choisie. À la première visite : concise pour une personne
// nouvelle, détaillée pour qui utilise déjà l'application. Noms fictifs. Captures : CAPTURES_ACCUEIL=<dossier>.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const LISTE = '9990001, Albatros, Ada\n9990002, Baobab, Boréal';

async function ouvrir(page, largeur = 1180) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    // Vu comme une personne, le banc reçoit aussi le rappel de sauvegarde, 1,5 s après un rechargement avec des résultats :
    // il couvre la page. On le ferme par son bouton.
    await page.addLocatorHandler(page.locator('#overlay-backup-reminder.actif'), () => page.locator('#modal-backup-reminder .modal-fermer').click());
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.goto(indexHtml);
    await attendreApplication(page);
    return erreurs;
}
const recharger = async (page) => { await page.evaluate(() => window.db.flush()); await page.reload(); await attendreApplication(page); };
const capture = async (page, nom) => { if (process.env.CAPTURES_ACCUEIL) await page.screenshot({ path: path.join(process.env.CAPTURES_ACCUEIL, `vues-${nom}.png`) }); };
const vues = (page) => page.evaluate(() => window.db.getSync('vuesDesEcrans', null));
const choix = (page, nom) => page.locator('.vc-choix').filter({ hasText: nom }).locator('visible=true');
const onglet = (page, nom) => page.locator(`.navigation-principale button[data-onglet="${nom}"]`);
const sousOnglet = (page, id) => page.locator(`.sous-navigation button[data-sous-onglet="${id}"]`);

/** Une classe et une pratique cumulative, par les étapes. */
async function classeEtPratique(page) {
    await versLEtape(page, 'classe');
    await page.fill('#vs-liste', LISTE);
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    await versLEtape(page, 'pratique');
    await page.locator('[data-action="VueSimple.choisirFamille"][data-param="cumulative"]').click();
    await repondreEtCreer(page);
    await expect(page.locator('#vs-bloc-regle')).toBeVisible();
}

/** La vue affichée, et elle seule ; le bouton enfoncé le dit. */
async function onVoit(page, id, vue) {
    await expect(page.locator('.vc-choix[aria-pressed="true"]').locator('visible=true')).toHaveText([vue === 'concise' ? 'Vue concise' : 'Vue détaillée']);
    await expect(page.locator(`#${id}`)).toHaveClass(vue === 'concise' ? /vc-concise/ : /^(?!.*vc-concise)/);
}

test('personne nouvelle : par les onglets, la vue concise d’abord, sous la barre et ses sous-onglets ; chaque écran garde sa vue, même rechargé', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await classeEtPratique(page);
    expect(await vues(page)).toEqual({ version: 1, depart: 'concise', ecrans: {} });

    await onglet(page, 'calendrier').click();
    await onVoit(page, 'calendrier-trimestre', 'concise');
    await expect(page.locator('#calendrier-trimestre #simple-classe-contenu')).toContainText('Albatros');
    await expect(page.locator('#v2-debutTrimestre')).toBeHidden();
    await expect(onglet(page, 'calendrier')).toHaveClass(/actif/);
    await expect(sousOnglet(page, 'calendrier-vue')).toBeVisible();
    await expect(page.locator('.vs-chaine').locator('visible=true')).toHaveCount(0);   // hors de la démarche, pas de chaîne
    await capture(page, 'onglet-concise');

    await choix(page, 'Vue détaillée').click();
    await onVoit(page, 'calendrier-trimestre', 'detaillee');
    await expect(choix(page, 'Vue détaillée')).toBeFocused();
    await expect(page.locator('#simple-classe-contenu')).toBeHidden();
    await capture(page, 'onglet-detaillee');

    // l'autre écran n'a pas suivi
    await onglet(page, 'conception').click();
    await sousOnglet(page, 'conception-pratiques-notation').click();
    await onVoit(page, 'conception-pratiques-notation', 'concise');
    await expect(page.locator('#conception-pratiques-notation #vs-bloc-regle')).toBeVisible();

    await recharger(page);
    await onglet(page, 'calendrier').click();
    await onVoit(page, 'calendrier-trimestre', 'detaillee');
    expect((await vues(page)).ecrans).toEqual({ 'calendrier-trimestre': 'detaillee' });

    // la démarche suit la même mémoire, sa chaîne en plus
    await versLAccueil(page);
    await page.locator('#aud [data-param="construire-une-note|classe"]').first().click();
    await onVoit(page, 'calendrier-trimestre', 'detaillee');
    await expect(page.locator('#calendrier-trimestre > .vc-tete .bc-etape')).toHaveCount(4);
    // et l'onglet, touché ensuite, la quitte
    await onglet(page, 'calendrier').click();
    await expect(page.locator('#calendrier-trimestre .bc-etape').locator('visible=true').filter({ hasText: 'Note finale' })).toHaveCount(0);
    expect(erreurs).toEqual([]);
});

test('qui utilise déjà l’application : la vue détaillée par les onglets, rien d’écrit avant un geste', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await classeEtPratique(page);
    await page.evaluate(async () => {
        for (const cle of ['demarchesAccueil', 'outilsAccueil', 'vuesDesEcrans']) await window.db.removeSync(cle);
        window.localStorage.setItem('laboCodex.vue', 'etendue');
    });
    await recharger(page);
    await onglet(page, 'calendrier').click();
    await onVoit(page, 'calendrier-trimestre', 'detaillee');
    expect(await vues(page)).toBeNull();
    await choix(page, 'Vue concise').click();
    await onVoit(page, 'calendrier-trimestre', 'concise');
    await sousOnglet(page, 'calendrier-vue').click();
    await expect(page.locator('#calendrier-vue')).toBeVisible();
    await sousOnglet(page, 'calendrier-trimestre').click();
    await onVoit(page, 'calendrier-trimestre', 'concise');
    expect(await vues(page)).toEqual({ version: 1, ecrans: { 'calendrier-trimestre': 'concise' } });
    expect(erreurs).toEqual([]);
});

test('le tableau : un seul à la fois, dans l’onglet comme dans la démarche ; un résultat inscrit se lit dans les deux vues', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await classeEtPratique(page);
    await onglet(page, 'evaluations').click();
    await sousOnglet(page, 'evaluations-tableau').click();
    await onVoit(page, 'evaluations-tableau', 'concise');
    await page.locator('#vs-tableau-hote [data-action="VueSimple.ouvrirProduction"]').first().click();
    await page.locator('#vs-production-nom').fill('Test fictif');
    await page.locator('#vs-production-points').fill('100');
    await page.locator('[data-action="VueSimple.ajouterProduction"]').click();
    await expect(page.locator('#evaluations-tableau #vs-tableau-hote')).toContainText('Test fictif');
    await expect(page.locator('#tableau-notation-hote')).toBeEmpty();
    await choix(page, 'Vue détaillée').click();
    await expect(page.locator('#tableau-notation-hote')).toContainText('Test fictif');
    await expect(page.locator('#vs-tableau-hote')).toBeEmpty();
    await choix(page, 'Vue concise').click();
    await expect(page.locator('#vs-tableau-hote')).toContainText('Test fictif');
    // quitté par l'accueil, une section sans sous-onglet : le contenu retourne dans la démarche
    await versLAccueil(page);
    await expect(page.locator('#section-simple-resultats #simple-resultats-contenu')).toHaveCount(1);
    await expect(page.locator('.vc-hote')).toHaveCount(0);
    await versLEtape(page, 'resultats');
    await expect(page.locator('#section-simple-resultats #vs-tableau-hote')).toContainText('Test fictif');
    expect(erreurs).toEqual([]);
});

test('« Note finale » s’ouvre toujours en vue concise, et sa bascule ne change pas la vue des résultats', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await classeEtPratique(page);
    await versLEtape(page, 'note');
    await choix(page, 'Vue détaillée').click();
    await expect(page.locator('#evaluations-tableau > .vc-tete .bc-ouvert')).toContainText('Note finale');
    expect((await vues(page)).ecrans).toEqual({});
    await choix(page, 'Vue concise').click();
    await expect(page.locator('#section-simple-note')).toBeVisible();
    await versLEtape(page, 'resultats');
    await choix(page, 'Vue détaillée').click();
    await page.locator('#evaluations-tableau > .vc-tete .bc-etape').nth(3).click();
    await expect(page.locator('#section-simple-note')).toBeVisible();
    expect(erreurs).toEqual([]);
});

test('un lien vers un réglage ouvre la vue détaillée, sans changer la vue choisie', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await classeEtPratique(page);
    await versLAccueil(page);
    await page.evaluate(() => naviguerVers('calendrier', 'trimestre'));
    await onVoit(page, 'calendrier-trimestre', 'detaillee');
    expect((await vues(page)).ecrans).toEqual({});
    expect(erreurs).toEqual([]);
});

test('par une carte de « Tes outils » : la dernière vue choisie, comme par l’onglet', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await classeEtPratique(page);
    await page.evaluate(() => window.db.setSync('outilsAccueil', { version: 1, cartes: ['calendrier-trimestre'] }));
    await recharger(page);
    await page.locator('.auj-to-case[data-id="calendrier-trimestre"] .auj-to-carte').first().click();
    await onVoit(page, 'calendrier-trimestre', 'concise');
    expect(erreurs).toEqual([]);
});

test('la démonstration : le choix vaut pour la visite, rien ne s’écrit chez la personne', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const avant = await vues(page);
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-demo-explorer').click();
    await expect(page.locator('body')).toHaveClass(/mode-demo/, { timeout: 30000 });
    await explorerSeul(page);
    await onglet(page, 'calendrier').click();
    await onVoit(page, 'calendrier-trimestre', 'detaillee');
    await choix(page, 'Vue concise').click();
    await onVoit(page, 'calendrier-trimestre', 'concise');
    await onglet(page, 'suivi').click();
    await onglet(page, 'calendrier').click();
    await onVoit(page, 'calendrier-trimestre', 'concise');
    expect(await vues(page)).toEqual(avant);
    expect(erreurs).toEqual([]);
});

for (const largeur of [1180, 820, 390]) {
    test(`${largeur} px : le sélecteur à la même place dans les deux vues, 44 px au moins, rien ne déborde`, async ({ page }) => {
        await ouvrir(page, largeur);
        await classeEtPratique(page);
        const debord = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        const place = async () => { await page.evaluate(() => { window.scrollTo(0, 0); return Promise.all(document.getAnimations().filter((a) => a.effect.getComputedTiming().endTime < 5000).map((a) => a.finished.catch(() => {}))).then(() => true); }); const b = await page.locator('.vc-selecteur').locator('visible=true').boundingBox(); return { x: Math.round(b.x), y: Math.round(b.y), h: b.height }; };
        for (const etape of ['classe', 'pratique']) {
            await versLEtape(page, etape);
            const concise = await place();
            await capture(page, `${etape}-concise-${largeur}`);
            expect(await debord()).toBeLessThanOrEqual(0);
            await choix(page, 'Vue détaillée').click();
            const detaillee = await place();
            await capture(page, `${etape}-detaillee-${largeur}`);
            expect(concise.h).toBeGreaterThanOrEqual(44);
            expect(Math.abs(concise.x - detaillee.x), etape).toBeLessThanOrEqual(4);
            await choix(page, 'Vue concise').click();
        }
        // par l'onglet, la barre des sous-onglets est là dans les deux vues : la hauteur non plus ne bouge pas
        if (largeur < 700) return;
        await onglet(page, 'calendrier').click();
        const parOnglet = await place();
        await choix(page, 'Vue détaillée').click();
        expect(Math.abs((await place()).y - parOnglet.y)).toBeLessThanOrEqual(2);
    });
}
