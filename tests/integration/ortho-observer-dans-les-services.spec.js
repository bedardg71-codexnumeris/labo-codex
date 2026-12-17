import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 17 déc. 2026 — « OBSERVER » DANS LES SERVICES (lot 4 de la 1.280) : LE CHEMIN ENTIER, DEPUIS UN ESPACE VIDE.
//
// Cadrage : plans de travail/CADRAGE-2026-12-17-lot-4-observer-dans-les-services.md.
// Rapport : plans de travail/RAPPORT-2026-12-17-lot-4-observer-dans-les-services.md.
//
// Une personne seule crée son service, un processus, ouvre deux dossiers, ferme l'épisode du second, touche « Observer »
// sur l'écran des dossiers, choisit le processus, inscrit une conversation pour la première élève, ferme, et relit le
// dossier. Joué à 1180 px (l'iPad à l'horizontale, le Mac) et à 820 px (l'iPad à la verticale).
//
// Ce que le banc tient, dans l'application ENTIÈRE (le répartiteur `data-action` de main.js compris) :
//   - la porte est sur l'écran « Dossiers », au-dessus de la liste ; le bouton a au moins 44 px ;
//   - le dossier sans épisode en cours ne défile pas, et l'écran le dit (question C) ;
//   - l'observation s'écrit dans `dossiersService`, sans séance, dans l'épisode en cours, à la date du jour (question B),
//     sans niveau (S1) ; RIEN dans `<trimestre>_inscriptionsCibles` ;
//   - le dossier la relit avec le mot « Conversation » (S2) ;
//   - aucun débordement horizontal, aucune erreur de console.
//
// Élèves et processus fictifs. Break-test (17 déc. 2026) : journal en fin de fichier.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i,
    /Failed to load resource/i, /CORS policy/i, /Unsafe attempt to load URL/i];   // les trois derniers : les mêmes refus, dits par Chromium (sessions du nuage)
const ELEVES = 'Zoé Tremblay-Fictif\n9990002 ; Inventé ; Yan';
const CAPTURES = process.env.ORTHO_CAPTURES || '';

async function ouvrir(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    await page.clock.setFixedTime(new Date('2026-12-17T10:00:00'));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    return erreurs;
}

const capture = async (page, nom) => { if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: false }); };
const vue = (page) => page.locator('#orthopedagogie-hote');
const fenetre = (page) => page.locator('.oc-fenetre');
const stock = (page) => page.evaluate(() => window.db.getSync('dossiersService', null));

async function creerLeService(page) {
    await expect(page.locator('body')).toHaveClass(/vue-simple/);
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-vue-etendue').click();
    const porte = page.locator('.accueil-porte', { hasText: 'Tu offres un service d’aide ?' });
    await porte.getByRole('button', { name: 'Commencer' }).click();
    await page.locator('#rencontres-dateDebut').fill('2026-08-24');
    await page.locator('#rencontres-dateFin').fill('2026-12-18');
    await page.locator('#rencontres-nomService').fill('Aide en français (fictif)');
    await page.locator('#rencontres-eleves').fill(ELEVES);
    await page.locator('[data-action="creerMonService"]').click();
    await expect(page.locator('body')).toHaveClass(/vue-ortho/);
}

async function ouvrirLeDossierDe(page, nom) {
    await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
    await vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: nom }).getByRole('button', { name: 'Ouvrir le dossier' }).click();
    await expect(vue(page).locator('.ortho-nom-dossier')).toHaveText(nom);
}

for (const largeur of [{ nom: '1180', width: 1180, height: 820 }, { nom: '820', width: 820, height: 1180 }]) {
    test.describe(`Observer dans les services — à ${largeur.nom} px de large`, () => {
        test.use({ viewport: { width: largeur.width, height: largeur.height } });

        test('la porte, le défilé sans le dossier fermé, l\'écriture dans le service, la relecture', async ({ page }) => {
            const erreurs = await ouvrir(page);
            await creerLeService(page);

            // Un processus à un critère.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Réglages du service' }).click();
            await vue(page).getByRole('button', { name: 'Ajouter un processus' }).click();
            await vue(page).locator('#ortho-processus-nom').fill('Réviser son texte');
            await vue(page).locator('#ortho-processus-criteres').fill('Relit à voix haute');
            await vue(page).getByRole('button', { name: 'Enregistrer le processus' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Processus enregistré.');

            // Deux dossiers ; l'épisode de Yan est fermé.
            await ouvrirLeDossierDe(page, 'Zoé Tremblay-Fictif');
            await ouvrirLeDossierDe(page, 'Yan Inventé');
            await vue(page).locator('#ortho-btn-fermer-episode').click();
            await vue(page).locator('form, .ortho-formulaire').getByRole('button', { name: 'Fermer l\'épisode' }).click();
            await expect(vue(page).locator('.ortho-succes')).toContainText('Épisode fermé.');

            // La porte : sur « Dossiers », au-dessus de la liste.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
            const bouton = vue(page).locator('#ortho-btn-observer');
            await expect(bouton).toHaveText('Observer');
            const mesure = await page.evaluate(() => {
                const b = document.getElementById('ortho-btn-observer').getBoundingClientRect();
                const l = document.getElementById('ortho-dossiers-ouverts').getBoundingClientRect();
                return { haut: Math.round(b.height), avant: b.bottom <= l.top, deborde: document.documentElement.scrollWidth - document.documentElement.clientWidth };
            });
            expect(mesure.haut).toBeGreaterThanOrEqual(44);
            expect(mesure.avant).toBe(true);
            expect(mesure.deborde).toBeLessThanOrEqual(0);
            await capture(page, `${largeur.nom}-1-porte`);

            // Observer : un seul processus, déjà retenu ; un dossier sur deux défile, et l'écran le dit.
            await bouton.click();
            await expect(fenetre(page).locator('#oc-cible-titre')).toHaveText('Le processus');
            await expect(fenetre(page).locator('[data-oc="groupe-entier"]')).toHaveText('Tous les dossiers ouverts (1)');
            await expect(fenetre(page).locator('[data-oc-sautes]')).toHaveText('1 dossier sans épisode de service en cours ne défile pas : ouvre ou rouvre d’abord son épisode.');
            await capture(page, `${largeur.nom}-2-choix`);
            await fenetre(page).locator('[data-oc="commencer"]').click();
            await expect(fenetre(page).locator('.oc-pastille-nom')).toHaveText(['Zoé Tremblay-Fictif']);
            await expect(fenetre(page).locator('#oc-nom')).toHaveText('Zoé Tremblay-Fictif');
            await expect(fenetre(page).locator('.oc-marque--absent')).toHaveCount(0);

            // Une conversation, un critère non respecté, une note.
            await fenetre(page).locator('[data-oc="origine"][data-valeur="conversation"]').click();
            await expect(fenetre(page).locator('.oc-origine')).toContainText('Ce que l’élève t’a dit, plutôt que ce que tu l’as vu·e faire.');
            await fenetre(page).locator('.tc-critere .tc-coche[data-valeur="non"]').click();
            await fenetre(page).locator('#oc-note').fill('Dit qu’elle ne relit jamais (fictif).');
            const deborde = await page.evaluate(() => { const f = document.querySelector('.oc-fenetre'); return f.scrollWidth - f.clientWidth; });
            expect(deborde).toBeLessThanOrEqual(0);
            await capture(page, `${largeur.nom}-3-observer`);
            await fenetre(page).locator('[data-oc="inscrire"]').click();
            await expect(fenetre(page).locator('#oc-fin-titre')).toHaveText('Fin de la liste');
            await expect(fenetre(page).locator('.oc-pastille--vu')).toHaveCount(1);
            await fenetre(page).locator('.modal-actions [data-oc="fermer"]').click();
            await expect(fenetre(page)).toHaveCount(0);

            // Ce qui est écrit : dans le service, sans séance, dans l'épisode en cours ; rien dans le trimestre.
            const s = await stock(page);
            const service = Object.values(s.services)[0];
            const zoe = service.dossiers.find((d) => d.prenom === 'Zoé');
            expect(service.observations).toHaveLength(1);
            expect(service.observations[0]).toMatchObject({ type: 'inscription', dossierId: zoe.id, niveau: null, date: '2026-12-17', seanceId: null,
                episodeId: zoe.episodes[0].id, origine: 'conversation' });
            const duTrimestre = await page.evaluate(() => [window.cle('inscriptionsCibles')].map((k) => [k, (window.db.getSync(k, []) || []).length]).filter((x) => x[1] > 0));
            expect(duTrimestre).toEqual([]);

            // Le dossier relit l'observation, avec son origine.
            await vue(page).locator('#ortho-dossiers-ouverts .ortho-ligne', { hasText: 'Zoé Tremblay-Fictif' }).getByRole('button', { name: 'Relire le dossier' }).click();
            const trace = vue(page).locator('[data-ortho-partie="observations"] .ortho-trace');
            await expect(trace).toHaveCount(1);
            await expect(trace.locator('.ortho-trace-origine')).toHaveText('Conversation');
            await expect(trace.locator('.ortho-trace-critere-non')).toHaveText('Relit à voix haute (non respecté)');
            await expect(trace.locator('.ortho-trace-texte')).toHaveText('Dit qu’elle ne relit jamais (fictif).');
            await expect(vue(page).locator('[data-ortho="dernier-niveau"]')).toHaveText('Aucun niveau inscrit');
            await capture(page, `${largeur.nom}-4-dossier`);

            expect(erreurs).toEqual([]);
        });
    });
}

/*
 * JOURNAL DU BREAK-TEST (17 déc. 2026, Chromium du nuage) : voir le rapport du lot, § « Vérification adverse ».
 */
