import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 10 déc. 2026 — LE CENTRE D'AIDE, LOTS A, C ET D : LE CHEMIN ENTIER, DEPUIS UN ESPACE VIDE.
//
// Plan : plans de travail/PLAN-2026-12-10-centre-d-aide.md. Rapport : plans de travail/RAPPORT-2026-12-10-centre-d-aide.md.
//
// Une accompagnatrice seule : accueil › la porte des services, les trois questions avec le type « Centre d'aide », le
// service créé, la vue du centre d'aide. Elle définit un besoin et deux cours, ouvre un dossier, choisit le cours de
// l'élève, ajoute une intervention rattachée à un besoin (sans texte), inscrit une séance. Joué à 1180 et à 820 px.
//
// Ce que le banc tient :
//   - la fiche du service porte `typeService: 'centre-aide'` ; la vue dit « Vue du centre d'aide » au menu et « Besoins » ;
//   - l'épisode du dossier porte le trimestre actif et le cours choisi ; aucun geste d'épisode à l'écran ;
//   - l'intervention porte `besoinsIds` et un texte vide ;
//   - aucune erreur en console, aucun débordement horizontal, des boutons d'au moins 44 px.
//
// Élèves, cours et besoins fictifs. Break-test : au rapport.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const ELEVES = 'Zoé Tremblay-Fictif\n9990002 ; Inventé ; Yan';
const CAPTURES = process.env.ORTHO_CAPTURES || '';

async function ouvrir(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    return erreurs;
}

const capture = async (page, nom) => { if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: true }); };
const vue = (page) => page.locator('#orthopedagogie-hote');
const stock = (page) => page.evaluate(() => window.db.getSync('dossiersService', null));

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

for (const largeur of [{ nom: '1180', width: 1180, height: 820 }, { nom: '820', width: 820, height: 1180 }]) {
    test.describe(`Centre d'aide — à ${largeur.nom} px de large`, () => {
        test.use({ viewport: { width: largeur.width, height: largeur.height } });

        test('le chemin entier : type choisi, besoin, cours, dossier, cours de l\'élève, intervention rattachée, séance', async ({ page }) => {
            const erreurs = await ouvrir(page);

            // Les trois questions, avec le type « Centre d'aide » : la phrase et le bouton suivent le choix.
            await page.locator('#entete-menu-bouton').click();
            await page.locator('#menu-vue-etendue').click();
            await page.locator('.accueil-porte', { hasText: 'Tu offres un service d’aide ?' }).getByRole('button', { name: 'Commencer' }).click();
            await expect(page.locator('#suivi-rencontres')).toBeVisible();
            await expect(page.locator('#rencontres-btnCreer')).toHaveText('Créer mon service');
            // ↻ 10 déc. 2026 (services d'aide) : le type par défaut est « Services adaptés », avec sa spécialité, « Orthopédagogie » ;
            // la spécialité se retire quand on choisit « Centre d'aide ».
            await expect(page.locator('#rencontres-typeService label')).toHaveText(['Services adaptés', 'Centre d’aide']);
            await expect(page.locator('#rencontres-specialite-groupe')).toBeVisible();
            await expect(page.locator('#rencontres-specialite option')).toHaveText(['Orthopédagogie']);
            if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, 'services-' + largeur.nom + '-trois-questions.png'), fullPage: true });
            await page.locator('input[name="rencontres-typeService"][value="centre-aide"]').check();
            await expect(page.locator('#rencontres-specialite-groupe')).toBeHidden();
            await expect(page.locator('#rencontres-btnCreer')).toHaveText('Créer mon service');   // ↻ 11 déc. 2026 : même bouton pour les deux types
            await expect(page.locator('#rencontres-intro-questions')).toContainText('centre d’aide');
            await page.locator('#rencontres-dateDebut').fill('2026-08-24');
            await page.locator('#rencontres-dateFin').fill('2026-12-18');
            await page.locator('#rencontres-nomService').fill('Aide en lecture (fictif)');
            await page.locator('#rencontres-eleves').fill(ELEVES);
            await page.locator('[data-action="creerMonService"]').click();
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);
            await expect(vue(page).locator('.ortho-titre')).toHaveText('Aide en lecture (fictif)');
            const fiche = await page.evaluate(() => (window.db.getSync('cours', []) || []).find((c) => c.nature === 'service'));
            expect(fiche.typeService).toBe('centre-aide');
            const trimestreId = await page.evaluate(() => window.obtenirTrimestreId());

            // Réglages du service : « Besoins » au lieu de « Processus », et un écran de plus, « Cours ».
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Réglages du service' }).click();
            await expect(page.locator('#ortho-sous-navigation [aria-current="page"]')).toHaveText('Besoins');
            await expect(page.locator('#ortho-sous-navigation')).not.toContainText('Processus');
            await vue(page).getByRole('button', { name: 'Ajouter un besoin' }).click();
            await vue(page).locator('#ortho-processus-nom').fill('Comprendre le texte (fictif)');
            await vue(page).getByRole('button', { name: 'Enregistrer le besoin' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Besoin enregistré.');
            await page.locator('#ortho-sous-navigation').getByRole('button', { name: 'Cours' }).click();
            for (const nom of ['101 (fictif)', '102 (fictif)']) {
                await vue(page).locator('#ortho-btn-cours').click();
                await vue(page).locator('#ortho-cours-nom').fill(nom);
                await vue(page).getByRole('button', { name: 'Enregistrer le cours' }).click();
                await expect(vue(page).locator('.ortho-succes')).toHaveText('Cours enregistré.');
            }
            await tientDansLaLargeur(page);
            await capture(page, `centre-${largeur.nom}-1-cours`);

            // Le dossier de Zoé : « Ce trimestre », aucun geste d'épisode, le cours de l'élève se choisit.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
            await vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: 'Zoé Tremblay-Fictif' }).getByRole('button', { name: 'Ouvrir le dossier' }).click();
            await expect(vue(page).locator('.ortho-nom-dossier')).toHaveText('Zoé Tremblay-Fictif');
            await expect(vue(page)).toContainText('Ce trimestre');
            await expect(vue(page).getByRole('button', { name: /épisode/i })).toHaveCount(0);
            await vue(page).locator('#ortho-cours-eleve').selectOption({ label: '102 (fictif)' });
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Cours de l\'étudiant·e : 102 (fictif).');

            // Une intervention rattachée à un besoin, sans précision écrite.
            await vue(page).locator('#ortho-btn-intervention').click();
            await vue(page).locator('#ortho-intervention-nom').fill('Lecture guidée (fictif)');
            await vue(page).locator('#ortho-intervention-besoins input[type="checkbox"]').check();
            await vue(page).locator('.ortho-formulaire .btn-principal').click();
            await expect(vue(page).locator('.ortho-intervention-nom')).toHaveText('Lecture guidée (fictif)');
            await expect(vue(page).locator('.ortho-intervention')).toContainText('Comprendre le texte (fictif)');

            // Une séance.
            await vue(page).locator('#ortho-btn-seance').click();
            await vue(page).locator('#ortho-seance-description').fill('Première rencontre (fictive).');
            await vue(page).locator('.ortho-formulaire .btn-principal').click();
            await expect(vue(page).locator('.ortho-seance-description')).toHaveText('Première rencontre (fictive).');
            await tientDansLaLargeur(page);
            await capture(page, `centre-${largeur.nom}-2-dossier`);

            // Ce qui est écrit : un épisode, calé sur le trimestre, avec le cours et l'intervention rattachée.
            const s = Object.values((await stock(page)).services)[0];
            expect(s.coursEleves.map((c) => c.nom)).toEqual(['101 (fictif)', '102 (fictif)']);
            const episodes = s.dossiers[0].episodes;
            expect(episodes).toHaveLength(1);
            expect(episodes[0].trimestreId).toBe(trimestreId);
            expect(episodes[0].coursEleveId).toBe(s.coursEleves[1].id);
            expect(episodes[0].fin).toBe(null);
            expect(episodes[0].interventions[0].besoinsIds).toEqual([s.ensemble.cibles[0].id]);
            expect(episodes[0].interventions[0].besoin).toBe('');
            expect(episodes[0].seances).toHaveLength(1);

            // Le menu : la vue porte son nom.
            await expect(page.locator('#menu-ortho-vue')).toContainText('Vue du centre d’aide');

            // Après un rechargement, la vue revient, dans les mêmes mots.
            await page.reload();
            await attendreApplication(page);
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);
            expect(erreurs).toEqual([]);
        });
    });
}
