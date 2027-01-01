import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 23 déc. 2026 — #1084, ENTRÉE 7.92 (lot C de la 1.287) : LES RENCONTRES D'UN SERVICE AU CALENDRIER DU TRIMESTRE.
//
// Rapport : plans de travail/RAPPORT-2026-12-23-rencontres-au-calendrier.md. La règle (service seulement, contexte
// actif, sans brouillon, mode anonymisé, cours inchangé) est tenue par tests/unit/rencontres-au-calendrier-1084.test.js ;
// ce banc tient le chemin à l'écran, depuis un espace vide, à 1180 et à 820 px :
//   - le service se crée par les trois questions (vue étendue : le drapeau des bancs est allumé) ;
//   - Cadre › Calendrier montre un badge le 15 septembre, « 2 » le 22, rien le 16, et « Rencontre » dans la légende ;
//   - le badge ne prend pas le toucher : la cible est la cellule, et la toucher ouvre Suivi › « Services d'aide », où la
//     rencontre est listée ;
//   - aucune erreur en console, aucun débordement horizontal.
//
// LES RENCONTRES SONT SEMÉES dans `<trimestre>_interventions`, estampillées du contexte actif : le formulaire
// « Planifier une rencontre » a ses propres bancs. CE QUE CE BANC NE COUVRE PAS : le vrai toucher sur l'iPad, Safari.
// Élèves et rencontres fictifs. Break-test (23 déc. 2026, Chromium) : l'attribut `data-action` retiré de la cellule →
// les deux largeurs rougissent à « #suivi-rencontres visible ».

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const ELEVES = 'Zoé Tremblay-Fictif\n9990002 ; Inventé ; Yan';
const CAPTURES = process.env.CALENDRIER_CAPTURES || '';

for (const largeur of [{ nom: '1180', width: 1180, height: 820 }, { nom: '820', width: 820, height: 1180 }]) {
    test.describe(`Rencontres au calendrier — à ${largeur.nom} px de large`, () => {
        test.use({ viewport: { width: largeur.width, height: largeur.height } });

        test('badge, nombre, légende, et le jour touché ouvre les rencontres', async ({ page }) => {
            const erreurs = [];
            const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
            page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
            page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
            await page.clock.setFixedTime(new Date('2026-09-10T10:00:00'));
            await page.goto(indexHtml);
            await attendreApplication(page);

            await page.evaluate(() => window.HoteOrthopedagogie.versVue());   // ↻ 1er janv. 2027 : hors d'un service, les trois questions sont dans l'espace
            await page.locator('#rencontres-dateDebut').fill('2026-08-24');
            await page.locator('#rencontres-dateFin').fill('2026-12-18');
            await page.locator('#rencontres-nomService').fill('Aide en français (fictif)');
            await page.locator('#rencontres-eleves').fill(ELEVES);
            await page.locator('[data-action="creerMonService"]').click();
            await expect(page.locator('body')).toHaveClass(/contexte-service/);

            await page.evaluate(async () => {
                const contexte = window.obtenirIdContexteActif();
                const r = (id, titre, date, heure) => ({ id, titre, date, heure, duree: 1, type: 'individuel', niveauRai: 3, contexte: 'hors-classe', description: '',
                    etudiants: [], analyse: null, observations: '', notesIndividuelles: {}, criteresCibles: [], objectifVise: '', bilan: null, statut: 'planifiee',
                    jamaisSauvegardee: false, groupeCoursId: contexte });
                window.db.setSync(window.cle('interventions'), [
                    r('R1', 'Lecture du sujet (fictif)', '2026-09-15', '10:00'),
                    r('R2', 'Plan du texte (fictif)', '2026-09-22', '09:00'),
                    r('R3', 'Relecture (fictif)', '2026-09-22', '13:00')
                ]);
                await window.db.flush();
            });

            await page.evaluate(() => window.naviguerVers('calendrier', 'vue'));
            const calendrier = page.locator('#conteneur-calendrier');
            const jour = (date) => calendrier.locator(`td[data-date="${date}"]`);
            await expect(jour('2026-09-15')).toBeVisible();
            await expect(jour('2026-09-15').locator('.cal-rencontre-badge')).toHaveText('');
            await expect(jour('2026-09-15')).toHaveAttribute('title', 'Rencontre : Lecture du sujet (fictif)');
            await expect(jour('2026-09-22').locator('.cal-rencontre-badge')).toHaveText('2');
            await expect(jour('2026-09-16').locator('.cal-rencontre-badge')).toHaveCount(0);
            await expect(calendrier.locator('.cal-rencontre-badge:not(.cal-rencontre-badge-legende)')).toHaveCount(2);
            await expect(calendrier.locator('[data-legende="rencontre"]')).toHaveText('Rencontre');

            // Le badge est visible, tient dans sa cellule, et laisse passer le toucher à la cellule.
            const mesure = await page.evaluate(() => {
                const td = document.querySelector('#conteneur-calendrier td[data-date="2026-09-22"]');
                const b = td.querySelector('.cal-rencontre-badge').getBoundingClientRect();
                const c = td.getBoundingClientRect();
                return { dedans: b.left >= c.left && b.right <= c.right && b.top >= c.top && b.bottom <= c.bottom, largeur: b.width, hauteur: b.height,
                    toucher: getComputedStyle(td.querySelector('.cal-rencontre-badge')).pointerEvents, curseur: getComputedStyle(td).cursor,
                    cellule: [Math.round(c.width), Math.round(c.height)],
                    deborde: document.documentElement.scrollWidth - document.documentElement.clientWidth };
            });
            expect(mesure.dedans).toBe(true);
            expect(mesure.largeur).toBeGreaterThanOrEqual(8);
            expect(mesure.toucher).toBe('none');
            expect(mesure.curseur).toBe('pointer');
            expect(mesure.deborde).toBeLessThanOrEqual(0);
            if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, `calendrier-service-${largeur.nom}.png`), fullPage: true });
            if (CAPTURES) await calendrier.locator('.calendrier-conteneur', { hasText: 'Septembre' }).screenshot({ path: path.join(CAPTURES, `septembre-${largeur.nom}.png`) });

            // Toucher le jour, dans le coin du badge : Suivi › « Services d'aide », où la rencontre est listée.
            await jour('2026-09-22').click({ position: { x: 8, y: 8 } });
            await expect(page.locator('#suivi-rencontres')).toBeVisible();
            await expect(page.locator('#listeRencontres')).toContainText('Plan du texte (fictif)');
            await expect(page.locator('#listeRencontres')).toContainText('Relecture (fictif)');

            expect(erreurs).toEqual([]);
        });
    });
}
