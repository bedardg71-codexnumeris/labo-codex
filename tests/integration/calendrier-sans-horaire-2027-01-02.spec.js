import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// Constat de Grégoire, 2 janv. 2027 : un trimestre créé sans horaire colorait le lundi, le mardi et le jeudi. Le premier cours
// de la banque devient actif d'office, et un vieil horaire rangé sous ce cours, sans trimestre, était resservi. Noms fictifs.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = process.env.CAPTURES_DEMARCHES || '';

test('sans horaire, aucun jour de cours au calendrier ; l’horaire du trimestre colore les siens ; 2026 inchangé', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-02T10:00:00'));
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);

    const jours = (session, annee, dates, horaire) => page.evaluate(({ session, annee, dates, horaire }) => {
        const seances = (noms) => noms.map((jour) => ({ jour, heureDebut: '10:00', heureFin: '12:00' }));
        db.setSync('cours', [{ id: 'C_LIT', codeCours: '601-FIC', nomCours: 'Littérature fictive', nature: 'cours' }]);
        db.setSync('seancesHoraire_C_LIT', seances(['lundi', 'mardi', 'jeudi']));
        window.creerTrimestre(session, annee);
        window.changerTrimestreActif(session.toLowerCase() + annee);
        db.setSync(cle('cadreCalendrier'), { ...dates, session, annee });
        if (horaire) db.setSync(cle('horaires'), [{ id: 'HOR_1', nom: 'Fictif', seances: seances(horaire) }]);
        window.chargerDropdownCoursV2();
        window.genererCalendrierComplet();
        window.afficherCalendrierScolaire();
        const c = document.getElementById('conteneur-calendrier');
        const colonnes = [...c.querySelectorAll('td.calendrier-jour-cours-reel')].map((td) => td.cellIndex);
        return {
            coursActif: db.getSync('infoCours', null)?.id, colores: [...new Set(colonnes)].sort(),
            neutres: c.querySelectorAll('td.calendrier-jour-ouvrable').length, semaine: c.textContent.includes('Sem. 1'),
        };
    }, { session, annee, dates, horaire });

    const hiver = { dateDebut: '2027-01-20', finCours: '2027-05-14', finTrimestre: '2027-05-25' };
    const sans = await jours('H', '2027', hiver);
    expect(sans).toMatchObject({ coursActif: 'C_LIT', colores: [], semaine: true });
    expect(sans.neutres).toBeGreaterThan(70);
    if (DOSSIER) {
        await page.evaluate(() => { window.afficherSection('cadre'); });
        await page.screenshot({ path: path.join(DOSSIER, 'calendrier-sans-horaire.png') });
    }
    expect((await jours('H', '2027', hiver, ['mercredi', 'vendredi'])).colores).toEqual([3, 5]);
    expect((await jours('A', '2026', { dateDebut: '2026-08-24', finCours: '2026-12-11', finTrimestre: '2026-12-22' })).colores).toEqual([1, 2, 4]);
});
