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
//   1 · sans groupe, le menu n'offre pas la vue ; avec la démo, on y entre par le menu ; basculer n'écrit rien dans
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

async function ouvrirLaDemo(page, largeur, hauteur) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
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

async function entrerParLeMenu(page) {
    await page.click('#entete-menu-bouton');
    await page.click('#menu-vue-captation');
    await expect(vue(page)).toBeVisible();
}

for (const [largeur, hauteur] of TAILLES) {
    test(`${largeur} × ${hauteur} · la vue de captation : entrer, choisir un groupe, observer, photographier, revenir`, async ({ page }) => {
        test.setTimeout(120000);
        const erreurs = await ouvrirLaDemo(page, largeur, hauteur);

        // ---- 1 · sans groupe, la vue ne s'offre pas
        await page.click('#entete-menu-bouton');
        await expect(page.locator('#menu-vue-simple')).toBeVisible();
        await expect(page.locator('#menu-vue-captation')).toBeHidden();
        await page.click('#entete-menu-bouton');
        expect(await page.evaluate(() => { VueSimple.basculer('captation'); return document.body.classList.contains('vue-captation'); }),
            'sans groupe, la bascule demandée donne la vue étendue').toBe(false);

        await entrerEnDemo(page);
        await page.evaluate(() => VueSimple.basculer('etendue'));

        // ---- avec la démo : la ligne du menu, ses deux mots ; basculer n'écrit rien dans les données
        const avant = await releve(page);
        await page.click('#entete-menu-bouton');
        const ligne = page.locator('#menu-vue-captation');
        await expect(ligne).toBeVisible();
        await expect(ligne.locator('[data-captation-mot="ligneMenu"]')).toHaveText('Vue de captation');
        await expect(ligne.locator('[data-captation-mot="sousLigneMenu"]')).toHaveText('Photographier et observer en classe');
        // La sous-ligne tient dans le menu (vu par Grégoire sur l'iPad, 21 déc. : elle débordait sur une seule ligne).
        const bords = await page.evaluate(() => {
            const d = (e) => e.getBoundingClientRect().right;
            return { sous: d(document.querySelector('#menu-vue-captation .entete-menu-sous')), menu: d(document.getElementById('entete-menu-panneau')) };
        });
        expect(bords.sous, 'la sous-ligne ne dépasse pas le menu').toBeLessThanOrEqual(bords.menu);
        await capture(page, `menu-${largeur}`);
        await ligne.click();
        await expect(vue(page)).toBeVisible();
        const apres = await releve(page);
        expect(ecarts(avant, apres, (k) => k !== 'ls:laboCodex.vue'), 'basculer n\'écrit rien dans les données').toEqual([]);
        expect(apres['ls:laboCodex.vue']).toBe('captation');

        // ---- l'écran : le titre, le menu du groupe (sans le service), les deux gestes ; rien d'autre
        await expect(vue(page).locator('.vc-titre')).toHaveText('En classe');
        await expect(vue(page).locator('label[for="vc-select-groupe"]')).toHaveText('Groupe');
        expect(await menuGroupe(page).locator('option').evaluateAll((o) => o.map((x) => x.value))).toEqual([GC_CRITERES, GC_CIBLES]);
        expect(await menuGroupe(page).locator('option').evaluateAll((o) => o.map((x) => x.value))).not.toContain(GC_SERVICE);
        expect(await vue(page).locator('button').evaluateAll((b) => b.map((x) => x.textContent))).toEqual(['Photographier une production', 'Observer']);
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

        // ---- le menu de l'en-tête, dans la vue : « Vue simple » et « Vue étendue », pas la ligne de la vue
        await page.click('#entete-menu-bouton');
        await expect(page.locator('#menu-vue-simple')).toBeVisible();
        await expect(page.locator('#menu-vue-etendue')).toBeVisible();
        await expect(page.locator('#menu-vue-captation')).toBeHidden();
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
        await expect(retour).toContainText('Revenir à « En classe »');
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
        await page.click('#entete-menu-bouton');
        await page.click('#menu-vue-etendue');
        await expect(page.locator('#section-accueil.active')).toBeVisible();
        await expect(page.locator('body')).not.toHaveClass(/vue-captation/);
        await expect(page.locator('#captation-retour')).toBeHidden();
        expect(await page.evaluate(() => localStorage.getItem('laboCodex.vue'))).toBe('etendue');

        expect(erreurs, 'aucune erreur de page').toEqual([]);
    });
}

// JOURNAL DES BREAK-TESTS (21 déc. 2026, Chromium) : voir le rapport, § « Vérification adverse ».
