import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 14 déc. 2026 — CENTRE D'AIDE COMPLET : LA RENCONTRE PONCTUELLE, « RENCONTRES SANS NOM », LE BILAN INDIVIDUEL.
//
// Rapport : plans de travail/RAPPORT-2026-12-14-centre-d-aide-complet.md. Le calcul est tenu par
// tests/unit/centre-d-aide-complet-2026-12-14.test.js ; ce banc tient le chemin à l'écran, depuis un espace vide, à 1180
// et à 820 px :
//   - « Dossiers » offre « Inscrire une rencontre ponctuelle » ; une rencontre sans nom et une nommée s'inscrivent sans
//     ouvrir de dossier, se listent, et l'une s'annule en deux gestes ;
//   - « Bilan » montre « Rencontres sans nom » sur sa ligne, hors des étudiant·es ;
//   - dans un dossier, « Copier le bilan du trimestre » met au presse-papiers le bilan individuel ;
//   - aucune erreur en console, aucun débordement, boutons d'au moins 44 px.
//
// CE QUE CE BANC NE COUVRE PAS : le vrai presse-papiers de WebKit et de l'iPad (doublé ici) ; la liste de suggestions
// (`datalist`) du champ « Intervention » sur l'iPad. Élèves, cours, besoin et interventions fictifs.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const ELEVES = 'Zoé Tremblay-Fictif\n9990002 ; Inventé ; Yan';
const CAPTURES = process.env.ORTHO_CAPTURES || '';
const rangees = (page, cle) => vue(page).locator(`[data-bilan="${cle}"] tbody tr`).evaluateAll((trs) => trs.map((tr) => [...tr.children].map((c) => c.textContent.trim())));

const capture = async (page, nom) => { if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: true }); };
const vue = (page) => page.locator('#orthopedagogie-hote');
const stock = (page) => page.evaluate(() => JSON.stringify(window.db.getSync('dossiersService', null)));

async function tientDansLaLargeur(page) {
    const mesure = await page.evaluate(() => ({
        deborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        dehors: Array.from(document.querySelectorAll('#orthopedagogie-hote *')).filter((el) => el.offsetParent !== null && el.getBoundingClientRect().right > window.innerWidth + 0.5)
            .map((el) => el.tagName + '.' + el.className).slice(0, 5),
        petits: Array.from(document.querySelectorAll('#orthopedagogie-hote button')).filter((b) => b.offsetParent !== null && Math.round(b.getBoundingClientRect().height) < 44)
            .map((b) => b.textContent.trim() + ' : ' + Math.round(b.getBoundingClientRect().height))
    }));
    expect(mesure.deborde).toBeLessThanOrEqual(0);
    expect(mesure.dehors).toEqual([]);
    expect(mesure.petits).toEqual([]);
}

async function rencontre(page, o) {
    await vue(page).locator('#ortho-btn-rencontre').click();
    if (o.nom) await vue(page).locator('#ortho-rencontre-nom').fill(o.nom);
    if (o.cours) await vue(page).locator('#ortho-rencontre-cours').selectOption({ label: o.cours });
    if (o.besoin) await vue(page).locator('#ortho-rencontre-besoins input[type="checkbox"]').check();
    if (o.intervention) await vue(page).locator('#ortho-rencontre-intervention').fill(o.intervention);
    await vue(page).locator('#ortho-form-rencontre .btn-principal').click();
    await expect(vue(page).locator('.ortho-succes')).toHaveText('Rencontre inscrite.');
}

for (const largeur of [{ nom: '1180', width: 1180, height: 820 }, { nom: '820', width: 820, height: 1180 }]) {
    test.describe(`Centre d'aide complet — à ${largeur.nom} px de large`, () => {
        test.use({ viewport: { width: largeur.width, height: largeur.height } });

        test('rencontres ponctuelles, leur ligne au bilan, et le bilan individuel copié', async ({ page }) => {
            const erreurs = [];
            const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
            page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
            page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
            await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
            await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
            await page.goto(indexHtml);
            await attendreApplication(page);

            await page.locator('#entete-menu-bouton').click();
            await page.locator('#menu-ortho-vue').click();
            await page.locator('input[name="rencontres-typeService"][value="centre-aide"]').check();
            await page.locator('#rencontres-dateDebut').fill('2026-08-24');
            await page.locator('#rencontres-dateFin').fill('2026-12-18');
            await page.locator('#rencontres-nomService').fill('Aide en lecture (fictif)');
            await page.locator('#rencontres-eleves').fill(ELEVES);
            await page.locator('[data-action="creerMonService"]').click();
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);

            await page.locator('#ortho-navigation').getByRole('button', { name: 'Réglages du service' }).click();
            await vue(page).locator('#ortho-btn-processus').click();
            await vue(page).locator('#ortho-processus-nom').fill('Comprendre le texte (fictif)');
            await vue(page).locator('[data-action="VueOrthopedagogie.enregistrerProcessus"]').click();
            await page.locator('#ortho-sous-navigation').getByRole('button', { name: 'Cours' }).click();
            await vue(page).locator('#ortho-btn-cours').click();
            await vue(page).locator('#ortho-cours-nom').fill('102 (fictif)');
            await vue(page).locator('[data-action="VueOrthopedagogie.enregistrerCours"]').click();

            // Zoé : un dossier, une séance.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
            await vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: 'Zoé Tremblay-Fictif' }).locator('[data-action="VueOrthopedagogie.ouvrirDossier"]').click();
            await vue(page).locator('#ortho-btn-seance').click();
            await vue(page).locator('#ortho-seance-description').fill('Rencontre de Zoé (fictive).');
            await vue(page).locator('.ortho-formulaire .btn-principal').click();

            // Trois rencontres ponctuelles : deux sans nom, une nommée ; l'une des sans nom s'annule.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
            await expect(vue(page).locator('#ortho-t-rencontres')).toHaveText('Rencontres ponctuelles');
            await rencontre(page, { cours: '102 (fictif)', besoin: true, intervention: 'Lecture guidée (fictif)' });
            await rencontre(page, {});
            await rencontre(page, { nom: 'Iris Passante-Fictive', intervention: 'Plan (fictif)' });
            await expect(vue(page).locator('#ortho-rencontres .ortho-rencontre')).toHaveCount(3);
            await tientDansLaLargeur(page);
            await capture(page, `complet-${largeur.nom}-1-rencontres`);
            const vide = vue(page).locator('#ortho-rencontres .ortho-rencontre').filter({ hasText: 'Sans nom' }).filter({ hasNotText: '102' });
            await vide.locator('[data-action="VueOrthopedagogie.demanderAnnulation"]').click();
            await vue(page).locator('[data-action="VueOrthopedagogie.confirmerAnnulationRencontre"]').click();
            await expect(vue(page).locator('#ortho-rencontres .ortho-rencontre')).toHaveCount(2);
            // Aucun dossier ouvert pour Iris.
            expect(await page.evaluate(() => Object.values(window.db.getSync('dossiersService', null).services)[0].dossiers.length)).toBe(1);

            // Le bilan : Zoé et Iris, une rencontre sans nom, trois séances.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Bilan', exact: true }).click();
            expect(await rangees(page, 'ensemble')).toEqual([['Étudiant·es rencontré·es', '2'], ['Rencontres sans nom', '1'], ['Séances', '3']]);
            expect(await rangees(page, 'besoins')).toEqual([['Comprendre le texte (fictif)', '0', '1'], ['Sans besoin rattaché', '', '1']]);
            const ecran = await vue(page).innerText();
            for (const nom of ['Zoé', 'Iris', 'Tremblay']) expect(ecran).not.toContain(nom);
            await tientDansLaLargeur(page);
            await capture(page, `complet-${largeur.nom}-2-bilan`);

            // Le bilan individuel de Zoé.
            await page.evaluate(() => {
                window.__copies = [];
                Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__copies.push(t); return Promise.resolve(); } } });
            });
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
            await vue(page).locator('#ortho-dossiers-ouverts [data-action="VueOrthopedagogie.relire"]').click();
            const avant = await stock(page);
            await vue(page).locator('[data-action="VueOrthopedagogie.copierBilanIndividuel"]').click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Bilan copié. Colle-le dans ton document : il s\'y range en tableau.');
            const colle = await page.evaluate(() => window.__copies[0]);
            expect(colle.split('\n').slice(0, 2)).toEqual(['Bilan de Zoé Tremblay-Fictif', 'Aide en lecture (fictif)']);
            expect(colle).toContain('Rencontre de Zoé (fictive).');
            expect(await stock(page)).toBe(avant);
            await tientDansLaLargeur(page);
            await capture(page, `complet-${largeur.nom}-3-dossier`);
            expect(erreurs).toEqual([]);
        });
    });
}
