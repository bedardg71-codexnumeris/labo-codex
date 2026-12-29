import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// « TES DÉMARCHES (ÉTAPE PAR ÉTAPE) » À L'ACCUEIL — 29 DÉCEMBRE 2026 (accueil unique, lots A et B)
// =======================================================================
// plans de travail/CADRAGE-2026-12-29-accueil-unique.md. Les fonctions pures ont leur banc Vitest
// (unit/accueil-demarches-2026-12-29.test.js) ; ce banc suit la démarche PAR L'INTERFACE, dans la vue étendue :
//   · sans démarche choisie, l'accueil d'avant ; elle s'ajoute et se retire dans la banque ;
//   · les quatre étapes ouvrent les écrans allégés, « Accueil » reste marqué, la vue de l'appareil n'est pas choisie ;
//   · « Voir tous les réglages » et « Revenir à l'essentiel », un écran à la fois ;
//   · la ligne des dates, puis le repli, l'agenda devant ;
//   · au rechargement ; anonymisé ; aux largeurs de l'iPad et d'un téléphone.
// Noms fictifs. Captures : CAPTURES_DEMARCHES=<dossier>.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const DOSSIER = process.env.CAPTURES_DEMARCHES || '';
const LISTE = '9990001, Albatros, Ada\n9990002, Baobab, Boréal';

async function ouvrir(page, largeur = 1180, clair = false) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c); window.afficherSection('accueil'); }, clair);
    return erreurs;
}
const capture = async (page, nom) => { if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, nom + '.png'), fullPage: true }); };
const demarche = (page) => page.locator('[data-demarche="construire-une-note"]');
const etape = (page, n) => page.locator('.aud-etape').nth(n);
const actif = (page) => page.locator('.navigation-principale:not(.navigation-vue-simple) button.actif');
const geste = (page, nom) => page.getByRole('button', { name: nom, exact: true }).locator('visible=true').first();
const range = (page) => page.evaluate(() => db.getSync('demarchesAccueil', null));

async function ajouterLaDemarche(page) {
    await page.locator('[data-to="reglage"]').click();
    await page.locator('.aud-puce').click();
    await page.locator('[data-to="reglage"]').click();
}

async function collerLaListe(page) {
    await etape(page, 0).getByRole('button').click();
    await page.locator('#vs-liste').fill(LISTE);
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
}

async function creerLaPratique(page) {
    await page.locator('#simple-pratique-contenu').getByText('Choisir l’alternative').click();
    await page.getByText('Choisir les standards').click();
    await page.locator('#simple-pratique-contenu textarea').first().fill('Analyser un texte\nRédiger');
    await page.getByText('Créer ma pratique').click();
    await expect(page.locator('#vs-bloc-cibles')).toBeVisible();
}

const auClicDeLaBarre = (page, onglet) => page.locator(`.navigation-principale:not(.navigation-vue-simple) button[data-onglet="${onglet}"]`).click();

/** Les dates, comme le Cadre les range : le trimestre a commencé il y a trois semaines. */
const poserLesDates = (page) => page.evaluate(() => {
    const jour = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
    const cadre = db.getSync(cle('cadreCalendrier'), {}) || {};
    window.sauvegarderDonneesSelonMode('cadreCalendrier', Object.assign({}, cadre, { dateDebut: jour(-21), finCours: jour(84) }));
    window.afficherSection('accueil');
});

test('sans démarche choisie, l’accueil d’avant ; elle s’ajoute et se retire dans la banque, et reste au rechargement', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await expect(page.locator('#aud')).toHaveCount(0);
    await expect(page.locator('.auj-agenda')).toHaveCount(1);
    expect(await range(page)).toBeNull();

    await page.locator('[data-to="reglage"]').click();
    const puce = page.locator('.aud-puce');
    await expect(puce).toHaveAttribute('aria-pressed', 'false');
    await capture(page, 'banque');
    await puce.click();
    await expect(puce).toHaveAttribute('aria-pressed', 'true');
    await expect(puce).toBeFocused();
    await expect(page.locator('#auj-to')).toHaveClass(/auj-to--reglage/);
    expect(await range(page)).toEqual({ version: 1, cartes: ['construire-une-note'] });
    await page.locator('[data-to="reglage"]').click();

    await expect(page.locator('#aud-titre')).toHaveText('Tes démarches (étape par étape)');
    await expect(page.locator('.aud-etape')).toHaveCount(4);
    await expect(etape(page, 0)).toHaveClass(/aud-etape--ici/);
    await expect(page.locator('.aud-etape .btn-principal')).toHaveCount(1);
    await expect(page.locator('.auj-agenda')).toHaveCount(0);   // aucune date : la démarche prend la place de la semaine
    await expect(page.locator('.aud-dates')).toHaveCount(0);

    await page.evaluate(() => db.flush());
    await page.reload();
    await attendreApplication(page);
    await expect(page.locator('.aud-etape')).toHaveCount(4);

    await page.locator('[data-to="reglage"]').click();
    await puce.click();
    await expect(page.locator('#aud')).toHaveCount(0);
    await expect(page.locator('.auj-agenda')).toHaveCount(1);
    expect(erreurs).toEqual([]);
});

test('ajoutée au-dessus de la semaine, la démarche ne fait pas fuir la banque sous le doigt', async ({ page }) => {
    await ouvrir(page);
    await ajouterLaDemarche(page);
    await collerLaListe(page);
    await poserLesDates(page);   // des dates, pas de pratique : la démarche se tient AU-DESSUS de la semaine
    await expect(page.locator('.auj-agenda')).toBeVisible();
    await page.locator('[data-to="reglage"]').click();
    const puce = page.locator('.aud-puce');
    await puce.click();
    await expect(page.locator('#aud')).toHaveCount(0);
    const haut = () => puce.evaluate((n) => n.getBoundingClientRect().top);
    await puce.evaluate((n) => window.scrollBy(0, n.getBoundingClientRect().top - 500));
    const avant = await haut();
    await puce.evaluate((n) => n.click());
    await expect(page.locator('#aud')).toHaveCount(1);
    expect(Math.abs((await haut()) - avant)).toBeLessThan(40);   // l'en-tête peut se resserrer (32 px)
});

test('de la liste à la note : les écrans allégés sous la barre complète, le passage et le retour, puis le repli', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await ajouterLaDemarche(page);
    await capture(page, 'depart');

    // 1. Listes
    await collerLaListe(page);
    await expect(actif(page)).toHaveAttribute('data-onglet', 'accueil');
    await expect(page.locator('body')).not.toHaveClass(/vue-simple/);
    expect(await page.evaluate(() => localStorage.getItem('laboCodex.vue'))).toBeNull();
    const chaine = page.locator('#simple-classe-contenu .vs-chaine .bc-etape');
    await expect(chaine).toHaveCount(4);
    await expect(chaine.nth(0)).toHaveClass(/bc-ouvert/);
    await expect(chaine.nth(0)).toHaveClass(/bc-complet/);
    await capture(page, 'classe');
    await geste(page, 'Voir tous les réglages').click();
    await expect(page.locator('#calendrier-trimestre')).toBeVisible();
    await expect(page.locator('#calendrier-trimestre .vs-revenir')).toHaveCount(2);
    await capture(page, 'classe-complet');
    await geste(page, 'Revenir à l’essentiel').click();
    await expect(page.locator('#simple-classe-contenu')).toBeVisible();
    await expect(page.locator('.vs-revenir')).toHaveCount(0);

    // sorti de l'écran complet par sa barre, le retour ne s'offre plus
    await geste(page, 'Voir tous les réglages').click();
    await expect(page.locator('#calendrier-trimestre .vs-revenir')).toHaveCount(2);
    await page.locator('.sous-navigation').getByText('Calendrier', { exact: true }).click();
    await expect(page.locator('.vs-revenir')).toHaveCount(0);
    await page.evaluate(() => VueSimple.aller('classe'));

    // 2. La pratique, par la chaîne ; l'écran complet ouvre SA fiche
    await chaine.nth(1).click();
    await creerLaPratique(page);
    await expect(page.locator('#simple-pratique-contenu')).not.toContainText(/vue étendue|vue simple/);
    await capture(page, 'pratique');
    await geste(page, 'Voir tous les réglages').click();
    await expect(page.locator('#conception-pratiques-notation')).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.getElementById('conception-pratiques-notation').innerText.includes('Informations de base'))).toBe(true);
    await expect(page.locator('#conception-pratiques-notation .vs-revenir')).toHaveCount(2);
    await capture(page, 'pratique-complet');
    await geste(page, 'Revenir à l’essentiel').click();
    await expect(page.locator('#vs-bloc-cibles')).toBeVisible();

    // 3. Les résultats : un seul tableau, dans l'écran affiché
    await page.locator('#simple-pratique-contenu .vs-chaine .bc-etape').nth(2).click();
    await expect(page.locator('#vs-tableau-hote')).toContainText('Albatros');
    await capture(page, 'resultats');
    await geste(page, 'Voir tous les réglages').click();
    await expect(page.locator('#tableau-notation-hote')).toContainText('Albatros');
    await expect(page.locator('#vs-tableau-hote')).toBeEmpty();
    await geste(page, 'Revenir à l’essentiel').click();
    await expect(page.locator('#vs-tableau-hote')).toContainText('Albatros');
    // quitté par la barre du haut, l'écran allégé rend le tableau
    await auClicDeLaBarre(page, 'accueil');
    await expect(page.locator('#vs-tableau-hote')).toBeEmpty();
    await expect(page.locator('#auj-racine')).toBeVisible();

    // La liste et la pratique sont réglées, sans dates : la ligne, la démarche ouverte, pas d'agenda
    await expect(page.locator('.aud-dates')).toContainText('Pose les dates de ton trimestre pour voir ton agenda ici.');
    await expect(page.locator('.aud-etape--faite')).toHaveCount(2);
    await expect(etape(page, 2)).toHaveClass(/aud-etape--ici/);
    await expect(page.locator('.aud-pli')).toHaveCount(0);
    await capture(page, 'sans-dates');
    await geste(page, 'Poser les dates').click();
    await expect(page.locator('#accordeon-gestion-trimestres')).not.toHaveClass(/ferme/);
    await capture(page, 'poser-les-dates');

    // Les dates posées : l'agenda devant, la démarche repliée dessous
    await poserLesDates(page);
    await expect(demarche(page)).toHaveClass(/aud-demarche--repliee/);
    expect(await page.evaluate(() => !!(document.querySelector('.auj-agenda').compareDocumentPosition(document.getElementById('aud')) & 4))).toBe(true);
    await capture(page, 'repliee');
    await geste(page, 'Voir les étapes').click();
    await expect(page.locator('.aud-etape')).toHaveCount(4);
    await expect(page.locator('.aud-pli')).toBeFocused();
    await expect(page.locator('.aud-pli')).toHaveAttribute('aria-expanded', 'true');
    await geste(page, 'Replier').click();
    await expect(page.locator('.aud-etape')).toHaveCount(0);
    await geste(page, 'Ouvrir le tableau').click();
    await expect(page.locator('#vs-tableau-hote')).toContainText('Albatros');

    // 4. La note
    await page.locator('#simple-resultats-contenu .vs-chaine .bc-etape').nth(3).click();
    await expect(page.locator('#simple-note-contenu')).toContainText('Albatros');
    await capture(page, 'note');
    expect(await range(page)).toEqual({ version: 1, cartes: ['construire-une-note'] });   // déplier ne s'écrit pas
    expect(erreurs).toEqual([]);
});

test('anonymisé, aucun écran de la démarche ne montre un nom', async ({ page }) => {
    await ouvrir(page);
    await ajouterLaDemarche(page);
    await collerLaListe(page);
    await page.locator('#simple-classe-contenu .vs-chaine .bc-etape').nth(1).click();
    await creerLaPratique(page);
    const nomme = (ecran) => page.locator(`#simple-${ecran}-contenu`).innerText().then((t) => /Albatros|Baobab/.test(t));
    for (const ecran of ['resultats', 'note']) {
        await page.evaluate((e) => VueSimple.aller(e), ecran);
        await expect.poll(() => nomme(ecran)).toBe(true);
    }
    await page.locator('#btn-toggle-anonymisation-nav').click();
    await expect.poll(() => page.evaluate(() => window.estModeAnonymisation())).toBe(true);
    await expect.poll(() => nomme('note')).toBe(false);   // l'écran affiché, sans le quitter
    for (const ecran of ['classe', 'resultats', 'note']) {
        await page.evaluate((e) => VueSimple.aller(e), ecran);
        expect(await nomme(ecran), ecran).toBe(false);
    }
});

for (const [largeur, clair] of [[1180, true], [820, false], [820, true], [390, true]]) {
    test(`rien ne déborde à ${largeur} px (${clair ? 'clair' : 'sombre'}), cibles de 44 px`, async ({ page }) => {
        await ouvrir(page, largeur, clair);
        const deborde = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        const petites = (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5).map((b) => b.textContent.trim()), sel);
        const avant = await deborde();
        await ajouterLaDemarche(page);
        await capture(page, `depart-${largeur}-${clair ? 'clair' : 'sombre'}`);
        expect(await deborde()).toBeLessThanOrEqual(avant);
        await collerLaListe(page);
        await page.locator('#simple-classe-contenu .vs-chaine .bc-etape').nth(1).click();
        await creerLaPratique(page);
        await capture(page, `pratique-${largeur}-${clair ? 'clair' : 'sombre'}`);
        expect(await petites('#simple-pratique-contenu .vs-chaine button, .vs-passage button')).toEqual([]);
        await poserLesDates(page);
        await expect(demarche(page)).toHaveClass(/aud-demarche--repliee/);
        await capture(page, `repliee-${largeur}-${clair ? 'clair' : 'sombre'}`);
        expect(await deborde()).toBeLessThanOrEqual(avant);
        expect(await petites('#aud button')).toEqual([]);
    });
}
