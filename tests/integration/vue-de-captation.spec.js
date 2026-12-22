import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { ouvrirEspaceVide, releve, ecarts } from './harness/deux-temps-de-banc.js';

// =======================================================================
// LA VUE DE CAPTATION, PREMIER TEMPS (21 DÉCEMBRE 2026)
// =======================================================================
// Consigne : `plans de travail/CONSIGNE-2026-12-20-vue-de-captation-temps-1.md` (approuvée par Grégoire le 20 déc.).
// Dans l'application réelle, avec la démo (deux groupes d'enseignant·e, dont un « Par standards », et un service),
// aux deux largeurs de la consigne (1 024 × 768, l'iPad ; 390 × 844, le téléphone du deuxième temps) :
//   1 · sans groupe, l'accueil garde la carte « Listes » ; avec la démo, la carte « Captation » la remplace et on entre par elle ; entrer n'écrit rien dans
//       les données ; l'écran porte le titre, le menu du groupe (sans le service) et les deux gestes, rien d'autre ;
//       rien ne déborde, tout ce qui se touche fait au moins 44 px ; le menu offre « Vue simple » et « Vue étendue » ;
//   2 · « Observer » suit la pratique du groupe choisi (critères, puis « Par standards »), et on revient à la vue ;
//   3 · « Photographier une production » : la liste de la fenêtre est celle du groupe choisi ; la photo passe par
//       « Préparer » ; la ligne de retour ramène à la vue ; l'importation confirmée y ramène d'elle-même, groupe gardé ;
//   4 · la page rechargée retrouve la vue ; « Vue étendue » la quitte.
// Jugé sous Chromium dans le conteneur (playwright.chromium.config.js) : Safari reste dû au Mac. L'appareil photo
// réel (`capture`) ne se juge que sur l'iPad.
//
// BREAK-TESTS (21 déc. 2026) : journal en fin de fichier.

const CAPTURES = process.env.CAPTURES_CAPTATION || '';
const JPEG = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
const photo = (nom) => ({ name: nom, mimeType: 'image/jpeg', buffer: Buffer.from(JPEG, 'base64') });
const TAILLES = [[1024, 768], [390, 844]];
const GC_CRITERES = 'GC_DEMO';       // la démo : une pratique par niveaux → « Observer » par critères
const GC_CIBLES = 'GC_DEMO_STD';     // la démo : « Par standards » → l'écran du tableau des cibles
const GC_SERVICE = 'GC_DEMO_ORTHO';  // la démo : un service, que la vue n'offre pas

const vue = (page) => page.locator('#section-captation.active #captation-contenu');
const menuGroupe = (page) => page.locator('#vc-select-groupe');
const actif = (page) => page.evaluate(() => (db.getSync('groupeCoursActif', null) || {}).id);

async function capture(page, nom) {
    if (!CAPTURES) return;
    fs.mkdirSync(CAPTURES, { recursive: true });
    await page.evaluate(() => document.querySelectorAll('.notifications-pile > *').forEach((n) => n.remove()));
    await page.screenshot({ path: path.join(CAPTURES, nom + '.png') });
}

// ↻ 21 déc. 2026 (balayage WebKit de la 1.283.0, règle 18, cas 2) : le WebKit de Playwright refuse d'écrire un Blob en
// IndexedDB (« Error preparing Blob/File data to be stored in object store », 8 fois sur 8 sur le Mac) : l'importation
// rendait « 0 fichier importé, 1 erreur » et la ligne du compte n'était verte que par hasard de lecture (6 passages
// rouges sur 8, sans reprise). Le magasin du banc du parcours 4 (parcours-4-recevoir-et-rendre-2026-11-09.spec.js),
// à l'identique, comme dans etats-vides-preparer-copies.spec.js. Sous Chromium : rien ne change.
async function magasinDeCopiesDuBanc(page) {
    if (page.context().browser().browserType().name() !== 'webkit') return;
    await page.addInitScript(() => {
        const CLE = '__banc_copies';
        const lire = () => { try { return JSON.parse(sessionStorage.getItem(CLE) || '{}'); } catch (e) { return {}; } };
        const ecrire = (o) => sessionStorage.setItem(CLE, JSON.stringify(o));
        const brancher = (db) => {
            db.storeBlob = async (enr) => {
                const u = new Uint8Array(await enr.blob.arrayBuffer());
                let bin = ''; for (let i = 0; i < u.length; i++) bin += String.fromCharCode(u[i]);
                const o = lire(); o[enr.id] = Object.assign({}, enr, { blob: null, b64: btoa(bin), type: enr.blob.type }); ecrire(o);
            };
            db.getBlob = async (id) => {
                const r = lire()[id]; if (!r) return null;
                const bin = atob(r.b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
                const enr = Object.assign({}, r, { blob: new Blob([u], { type: r.type }) }); delete enr.b64; delete enr.type; return enr;
            };
            db.deleteBlob = async (id) => { const o = lire(); delete o[id]; ecrire(o); };
            db.listBlobIds = async () => Object.keys(lire());
        };
        let interne;
        Object.defineProperty(window, 'db', { configurable: true, get: () => interne, set: (v) => { interne = v; if (v) brancher(v); } });
    });
}

async function ouvrirLaDemo(page, largeur, hauteur) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await magasinDeCopiesDuBanc(page);
    await ouvrirEspaceVide(page, largeur, hauteur);
    return erreurs;
}

async function entrerEnDemo(page) {
    await page.evaluate(() => explorerDonneesDemo());
    await page.waitForFunction(() => estEnModeDemo() && (db.getSync(cle('groupesCours'), []) || []).length > 0, null, { timeout: 30000 });
    // La bulle d'accueil de la démo : « Explorer seul·e » la ferme.
    const seul = page.getByRole('button', { name: /^Explorer seul/ });
    await seul.click({ timeout: 10000 }).catch(() => {});
}

const carte = (page, titre) => page.locator('#section-accueil .auj-outil').filter({ has: page.locator('.auj-outil-titre', { hasText: new RegExp('^' + titre + '$') }) });

async function entrerParLaCarte(page) {
    await page.evaluate(() => afficherSection('accueil'));
    await carte(page, 'Captation').locator('button').click();
    await expect(vue(page)).toBeVisible();
}

for (const [largeur, hauteur] of TAILLES) {
    test(`${largeur} × ${hauteur} · la vue de captation : entrer, choisir un groupe, observer, photographier, revenir`, async ({ page }) => {
        test.setTimeout(120000);
        const erreurs = await ouvrirLaDemo(page, largeur, hauteur);

        // ---- 1 · sans groupe, la vue ne s'offre pas : l'accueil garde la carte « Listes », le menu n'a aucune ligne pour elle
        await expect(carte(page, 'Listes')).toHaveCount(1);
        await expect(carte(page, 'Captation')).toHaveCount(0);
        expect(await page.locator('#menu-vue-captation').count(), 'plus de ligne au menu de l\'en-tête (Grégoire, 21 déc.)').toBe(0);
        expect(await page.evaluate(() => { VueSimple.basculer('captation'); return document.body.classList.contains('vue-captation'); }),
            'sans groupe, la bascule demandée donne la vue étendue').toBe(false);

        await entrerEnDemo(page);
        await page.evaluate(() => VueSimple.basculer('etendue'));

        // ---- 22 déc. 2026 (Grégoire) : un groupe mais aucune production encore : « Listes » reste. Lu sans rien écrire :
        // la lecture des productions est rendue vide le temps d'un rendu de l'accueil, puis remise.
        expect(await page.evaluate(() => {
            const vraie = db.getSync, k = cle('productions');
            db.getSync = function (c, d) { return c === k ? [] : vraie.apply(db, arguments); };
            try {
                afficherSection('accueil'); afficherAccueil();
                return { offerte: VueCaptation.estOfferte(), carte: VueCaptation.carteOfferte(),
                    titres: [...document.querySelectorAll('#section-accueil .auj-outil-titre')].map((e) => e.textContent.trim()) };
            } finally { db.getSync = vraie; afficherAccueil(); }
        })).toEqual({ offerte: true, carte: false,
            titres: ['Préparation', 'Listes', 'Pratique de notation', 'Travaux', 'Évaluations', 'Suivi du groupe', 'Suivi individuel', 'Résultats'] });

        // ---- avec la démo : la carte « Captation » à la place de « Listes » (2e de « Tes outils »), ses mots ; entrer n'écrit rien
        await page.evaluate(() => afficherSection('accueil'));
        await expect(carte(page, 'Captation')).toHaveCount(1);
        await expect(carte(page, 'Listes')).toHaveCount(0);
        expect(await page.locator('#section-accueil .auj-outil-titre').allTextContents()).toEqual(
            ['Préparation', 'Captation', 'Pratique de notation', 'Travaux', 'Évaluations', 'Suivi du groupe', 'Suivi individuel', 'Résultats']);
        await expect(carte(page, 'Captation').locator('.auj-outil-desc')).toHaveText('Photographier une production ou observer, en classe.');
        await expect(carte(page, 'Captation').locator('button')).toHaveText('Ouvrir la captation');
        expect(await carte(page, 'Captation').locator('.accueil-icone-mask').evaluate((e) => getComputedStyle(e).maskImage || getComputedStyle(e).webkitMaskImage),
            'la carte a son dessin').toContain('data:image/svg+xml');
        await carte(page, 'Captation').scrollIntoViewIfNeeded();
        await capture(page, `carte-accueil-${largeur}`);
        const avant = await releve(page);
        await carte(page, 'Captation').locator('button').click();
        await expect(vue(page)).toBeVisible();
        const apres = await releve(page);
        expect(ecarts(avant, apres, (k) => k !== 'ls:laboCodex.vue'), 'basculer n\'écrit rien dans les données').toEqual([]);
        expect(apres['ls:laboCodex.vue']).toBe('captation');

        // ---- l'écran : le titre, le menu du groupe (sans le service), les deux gestes ; rien d'autre
        await expect(vue(page).locator('.vc-titre')).toHaveText('Captation');
        await expect(vue(page).locator('label[for="vc-select-groupe"]')).toHaveText('Groupe');
        expect(await menuGroupe(page).locator('option').evaluateAll((o) => o.map((x) => x.value))).toEqual([GC_CRITERES, GC_CIBLES]);
        expect(await menuGroupe(page).locator('option').evaluateAll((o) => o.map((x) => x.value))).not.toContain(GC_SERVICE);
        expect(await vue(page).locator('button').evaluateAll((b) => b.map((x) => x.textContent))).toEqual(['‹ Revenir à l’accueil', 'Photographier une production', 'Observer']);
        expect(await vue(page).evaluate((h) => h.querySelectorAll('table, .tn-tableau, .tc-tableau').length), 'aucun tableau, aucun résultat').toBe(0);
        // Les barres de navigation et la bande du groupe de l'en-tête sont retirées de cet écran.
        await expect(page.locator('.entete .navigation-principale:not(.navigation-vue-simple)')).toBeHidden();
        await expect(page.locator('.entete-bas')).toBeHidden();
        await expect(page.locator('#captation-retour')).toBeHidden();
        // Rien ne déborde ; tout ce qui se touche fait au moins 44 px de haut.
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'aucun débordement horizontal').toBe(true);
        const hauteurs = await vue(page).locator('select, button').evaluateAll((e) => e.map((x) => Math.round(x.getBoundingClientRect().height)));
        expect(Math.min(...hauteurs), `hauteurs : ${hauteurs.join(', ')}`).toBeGreaterThanOrEqual(44);
        const droites = await vue(page).locator('select, button').evaluateAll((e) => e.map((x) => Math.round(x.getBoundingClientRect().right)));
        expect(Math.max(...droites)).toBeLessThanOrEqual(largeur);
        await capture(page, `vue-de-captation-${largeur}`);

        // ---- le menu de l'en-tête, dans la vue : « Vue simple » et « Vue étendue » (on sort par la seconde)
        await page.click('#entete-menu-bouton');
        await expect(page.locator('#menu-vue-simple')).toBeVisible();
        await expect(page.locator('#menu-vue-etendue')).toBeVisible();
        await page.click('#entete-menu-bouton');

        // ---- 2 · « Observer » suit la pratique du groupe choisi
        expect(await actif(page)).toBe(GC_CRITERES);
        await vue(page).getByRole('button', { name: 'Observer' }).click();
        const ecran = page.locator('.oc-overlay .oc-fenetre');
        await expect(ecran).toBeVisible();
        expect(await page.evaluate(() => ObserverCriteres.estParStandards()), 'premier groupe : par critères').toBe(false);
        await page.keyboard.press('Escape');
        await expect(ecran).toBeHidden();
        await expect(vue(page)).toBeVisible();

        await menuGroupe(page).selectOption(GC_CIBLES);
        await expect.poll(() => actif(page), { message: 'le groupe choisi devient le groupe actif, par le chemin de l\'en-tête' }).toBe(GC_CIBLES);
        expect(await page.locator('#selectGroupeCoursHeader').inputValue(), 'le menu de l\'en-tête suit').toBe(GC_CIBLES);
        await expect(menuGroupe(page)).toHaveValue(GC_CIBLES);
        await vue(page).getByRole('button', { name: 'Observer' }).click();
        await expect(ecran).toBeVisible();
        expect(await page.evaluate(() => ObserverCriteres.estParStandards()), 'second groupe : « Par standards »').toBe(true);
        // Les cibles de l'écran sont celles de la pratique du groupe.
        const ciblesAttendues = await page.evaluate(() => TableauCibles.completerContexte(TableauNotation.construireContexte()).cibles.map((c) => c.etiquette));
        expect(ciblesAttendues.length).toBeGreaterThan(0);
        await expect(ecran).toContainText(ciblesAttendues[0]);
        await capture(page, `observer-par-standards-${largeur}`);
        await page.keyboard.press('Escape');
        await expect(ecran).toBeHidden();
        await expect(vue(page)).toBeVisible();
        expect(await actif(page), 'groupe gardé').toBe(GC_CIBLES);

        // ---- 3 · « Photographier une production » : la liste est celle du groupe choisi ; la photo passe par « Préparer »
        await vue(page).getByRole('button', { name: 'Photographier une production' }).click();
        const fenetre = page.locator('#overlay-photo-copie');
        await expect(fenetre.getByRole('heading')).toHaveText('Photographier une production');
        const offerts = await fenetre.locator('select').first().locator('option').evaluateAll((o) => o.map((x) => x.value).filter(Boolean));
        const duGroupe = await page.evaluate(() => obtenirEtudiantsCoursActif().map((e) => String(e.da)));
        expect(offerts.slice().sort(), 'les étudiant·es de la fenêtre sont ceux du groupe choisi').toEqual(duGroupe.slice().sort());
        expect(offerts.length).toBeGreaterThan(0);
        await fenetre.locator('select').first().selectOption(offerts[0]);
        const production = await fenetre.locator('select').nth(1).locator('option').evaluateAll((o) => o.map((x) => x.value).filter(Boolean)[0]);
        await fenetre.locator('select').nth(1).selectOption(production);
        await capture(page, `photographier-${largeur}`);
        const [choix] = await Promise.all([page.waitForEvent('filechooser'), fenetre.getByRole('button', { name: 'Prendre la photo' }).click()]);
        await choix.setFiles(photo('IMG_0001.jpg'));
        await fenetre.getByRole('button', { name: 'Terminer' }).click();
        await expect(fenetre).toBeHidden();
        // « Préparer » : le chemin de toute importation. La vue reste prise ; la ligne de retour se montre.
        await expect(page.locator('#section-evaluations.active')).toBeVisible();
        await expect(page.locator('body')).toHaveClass(/vue-captation/);
        const retour = page.locator('#captation-retour button');
        await expect(retour).toBeVisible();
        await expect(retour).toContainText('Revenir à la captation');
        await expect.poll(() => page.evaluate(() => travauxImport.obtenirFileDAttente().length)).toBe(1);
        await capture(page, `preparer-avec-retour-${largeur}`);
        await retour.click();
        await expect(vue(page)).toBeVisible();
        expect(await actif(page), 'groupe gardé').toBe(GC_CIBLES);
        await expect(page.locator('#captation-retour')).toBeHidden();

        // L'importation confirmée ramène d'elle-même à la vue (les dialogues du banc acceptent).
        await page.evaluate(() => { afficherSection('evaluations'); afficherSousSection('evaluations-importer'); });
        await expect(page.locator('#section-evaluations.active')).toBeVisible();
        const nbAvant = await page.evaluate(() => (db.getSync(cle('fichiersTravaux'), []) || []).length);
        await page.evaluate(() => travauxUI.lancerImport());
        await expect(vue(page)).toBeVisible({ timeout: 20000 });
        expect(await page.evaluate(() => (db.getSync(cle('fichiersTravaux'), []) || []).length)).toBe(nbAvant + 1);
        expect(await actif(page), 'groupe gardé').toBe(GC_CIBLES);

        // ---- 4 · la page rechargée retrouve la vue ; « Vue étendue » la quitte
        await page.evaluate(() => db.flush());
        await page.reload();
        await page.waitForFunction(() => typeof window.db !== 'undefined' && window.VueCaptation && document.body.classList.contains('vue-posee'));
        await expect(vue(page)).toBeVisible({ timeout: 20000 });
        await expect(menuGroupe(page)).toHaveValue(GC_CIBLES);
        // ---- 22 déc. 2026 : la sortie, en haut de l'écran, ramène à l'accueil avec toutes les barres
        const sortie = vue(page).locator('.vc-sortie button');
        await expect(sortie).toHaveText(/Revenir à l’accueil/);
        expect((await sortie.boundingBox()).height).toBeGreaterThanOrEqual(44);
        expect((await sortie.boundingBox()).y, 'au-dessus du titre').toBeLessThan((await vue(page).locator('.vc-titre').boundingBox()).y);
        await sortie.click();
        await expect(page.locator('#section-accueil.active')).toBeVisible();
        if (largeur >= 1024) await expect(page.locator('.entete .navigation-principale:not(.navigation-vue-simple)')).toBeVisible();
        await expect(carte(page, 'Captation'), 'sorti·e de la captation, la carte est là pour y revenir').toHaveCount(1);
        await expect(page.locator('body')).not.toHaveClass(/vue-captation/);
        await expect(page.locator('#captation-retour')).toBeHidden();
        expect(await page.evaluate(() => localStorage.getItem('laboCodex.vue'))).toBe('etendue');

        expect(erreurs, 'aucune erreur de page').toEqual([]);
    });
}

// JOURNAL DES BREAK-TESTS (21 déc. 2026, Chromium) : voir le rapport, § « Vérification adverse ».
