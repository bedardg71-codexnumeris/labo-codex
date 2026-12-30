import { test, expect } from '@playwright/test';
import { entrerDansLaDemo } from './harness/parcours-de-comparaison.js';

// PROFIL : SEPT AFFIRMATIONS FAUSSES CORRIGÉES (30 déc. 2026, #1419).
// Rapport : plans de travail/RAPPORT-2026-12-30-corrections-du-profil.md. Tout se joue dans la démo (données fictives) :
// le groupe « Par standards », où l'on pose des présences et une seule production évaluée ; le groupe hybride tel quel ;
// le même sous une pratique cumulative fictive. Les règles sont en Vitest (tests/unit/profil-corrections-2026-12-30.test.js).

const NIVEAU_1 = 'Niveau 1 - Universel';   // ↻ #1421, dépistage lot 3 : la RàI lit la note des cibles
const C3 = 'Moyenne pondérée des niveaux retenus aux cibles';
const ELEVE_CIBLES = '9700002';   // 77,5 % à l'onglet « Cibles »
const ELEVE_HYBRIDE = 'DEMO004';

async function choisir(page, gc) {
    await page.selectOption('#selectGroupeCoursHeader', gc);
    await expect.poll(() => page.evaluate(() => (db.getSync('groupeCoursActif', null) || {}).id)).toBe(gc);
}

/** Le profil, sur une section ; vérifie au passage que rien ne déborde, aux deux largeurs. */
async function section(page, da, nom) {
    await page.evaluate(({ d, s }) => {
        window.afficherSection('suivi');
        window.afficherSousSection('suivi-profil');
        window.afficherProfilComplet(d);
        window.changerSectionProfil(s);
    }, { d: da, s: nom });
    const corps = page.locator('#contenuProfilEtudiant .profil-contenu-body').first();
    await expect(corps).toBeVisible({ timeout: 30000 });
    for (const largeur of [820, 1180]) {
        await page.setViewportSize({ width: largeur, height: 820 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    }
    return corps;
}

test.describe('Profil : ce qu\'il affirme est vrai', () => {
    test.describe.configure({ timeout: 120000 });

    test('« Par standards » : ni « Non-participation », ni « Non remis », ni tiret à la place de la note (points 1 à 4)', async ({ page }) => {
        await entrerDansLaDemo(page);
        await choisir(page, 'GC_DEMO_STD');
        await page.evaluate(() => {
            const copie = (nom, d) => JSON.parse(JSON.stringify(db.getSync(cle(nom), d)));
            const poser = (nom, v) => db.setSync(cle(nom), v); // security-ok: fixture de test
            // Une seule production évaluée dans le groupe, pour une autre personne, et des présences pour tout le monde.
            const production = obtenirDonneesSelonMode('productions').find((p) => p.type !== 'portfolio');
            const evaluations = copie('evaluationsSauvegardees', []);
            const modele = JSON.parse(JSON.stringify(evaluations.find((e) => e.verrouillee !== false && typeof e.noteFinale === 'number')));
            poser('evaluationsSauvegardees', evaluations.concat([Object.assign(modele, { id: 'FICTIVE1', etudiantDA: '9700001', productionId: production.id, coursId: production.coursId || 'demo-cours-std', groupe: '00003' })]));
            const dates = Object.keys(obtenirSeancesCompletes()).sort().slice(0, 5);
            poser('presences', copie('presences', []).concat(obtenirEtudiantsCoursActif().flatMap((e) => dates.map((date) => ({ da: e.da, date, coursId: 'demo-cours-std', groupe: '00003', periodesPresentes: obtenirNombrePeriodesSeance(date) })))));
            calculerEtSauvegarderIndicesAssiduite();
        });
        expect(await page.evaluate((d) => ({ jugeable: depistagePeutJugerLaNonParticipation().possible, assiduite: calculerTousLesIndices(d).A }), ELEVE_CIBLES)).toEqual({ jugeable: true, assiduite: 100 });

        const accompagnement = await section(page, ELEVE_CIBLES, 'accompagnement');
        await expect(accompagnement).toContainText(NIVEAU_1);
        await expect(accompagnement).toContainText(C3);
        await expect(accompagnement).toContainText(/77,5\s%/);
        await expect(accompagnement).not.toContainText('Non-participation');

        const acp = await section(page, ELEVE_CIBLES, 'mobilisation');
        await expect(acp.locator('.profil-valeur-grande-bleu', { hasText: /77,5\s%/ })).toBeVisible();
        await expect(acp).toContainText(C3);
        await expect(acp).not.toContainText(/portfolio|meilleur/i);

        const productions = await section(page, ELEVE_CIBLES, 'productions');
        await expect(productions).toContainText('Niveau inscrit');

        const rapport = await page.evaluate((d) => genererRapportAPI(d), ELEVE_CIBLES);
        expect(rapport).toContain('La lecture analytique : 3 · Acquis');
        expect(rapport).not.toContain('0 productions');
    });

    test('hybride : le vrai nombre de productions retenues, un compte par sorte de jeton (points 5 et 6)', async ({ page }) => {
        await entrerDansLaDemo(page);
        await choisir(page, 'GC_DEMO');
        await expect(await section(page, ELEVE_HYBRIDE, 'accompagnement')).toContainText(/Calculée sur les 6 /);
        const acp = await section(page, ELEVE_HYBRIDE, 'mobilisation');
        await expect(acp.locator('.profil-encadre-jetons-compteur')).toHaveText(/^\s*Délai\s:\s\d\s\/\s2 · Reprise\s:\s\d\s\/\s2 · Reprise\sciblée\s:\s\d\s\/\s2\s*$/);
        expect(await acp.locator('.profil-encadre-jetons').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    });

    test('cumulative : le diviseur et les poids sont arrondis (point 7)', async ({ page }) => {
        await entrerDansLaDemo(page);   // la démo s'ouvre sur GC_DEMO : le rechoisir réécrivait `groupesCours` PENDANT la pose (#1423)
        expect(await page.evaluate(() => db.getSync('groupeCoursActif', {}).id)).toBe('GC_DEMO');
        await page.evaluate(() => {
            const copie = (nom) => JSON.parse(JSON.stringify(db.getSync(cle(nom), [])));
            const poser = (nom, v) => db.setSync(cle(nom), v); // security-ok: fixture de test
            poser('pratiquesConfigurables', copie('pratiquesConfigurables').concat([{ id: 'fictive-cumulative', nom: 'Cumulative fictive', type: 'sommative', dansBibliotheque: true }]));
            poser('groupesCours', copie('groupesCours').map((g) => (g.id === 'GC_DEMO' ? Object.assign(g, { pratiqueId: 'fictive-cumulative' }) : g)));
        });
        await choisir(page, 'GC_DEMO_STD');   // changer de groupe et revenir : la pratique posée devient l'active
        await choisir(page, 'GC_DEMO');
        await expect.poll(() => page.evaluate(() => obtenirTypePratiqueActive())).toBe('sommative');
        const productions = await section(page, ELEVE_HYBRIDE, 'productions');
        await expect(productions).toContainText(/× 6,67 .*÷ 93,36 =/);
        await expect(productions).not.toContainText('93.36');
    });
});
