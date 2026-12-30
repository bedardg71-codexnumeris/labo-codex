import { test, expect } from '@playwright/test';
import path from 'node:path';
import { entrerDansLaDemo } from './harness/parcours-de-comparaison.js';

// PROFIL SELON LA FAMILLE DE PRATIQUE (30 déc. 2026, #1420 ; dépistage, lot 2).
// Rapport : plans de travail/RAPPORT-2026-12-30-profil-selon-la-famille.md. Tout se joue dans la démo (données fictives) :
// le groupe hybride tel quel ; le même sous une pratique cumulative fictive ; le groupe « Par standards », où l'on donne
// deux seuils à l'échelle et deux niveaux de plus à une cible. Les règles sont en Vitest (tests/unit/profil-selon-la-famille-2026-12-30.test.js).
// CAPTURES_LOT_2=<dossier> : les captures, à 1180 et 820 px, clair et sombre.

const CAPTURES = process.env.CAPTURES_LOT_2 || '';
const CIBLES = '9700002', HYBRIDE = 'DEMO004';
const panneau = (page, id) => page.locator('.onglet-developpement-panel[data-panel="' + id + '"]');

async function choisir(page, gc) {
    await page.selectOption('#selectGroupeCoursHeader', gc);
    await expect.poll(() => page.evaluate(() => (db.getSync('groupeCoursActif', null) || {}).id)).toBe(gc);
}

async function ouvrir(page, da) {
    await page.evaluate((d) => {
        window.afficherSection('suivi');
        window.afficherSousSection('suivi-profil');
        window.afficherProfilComplet(d);
    }, da);
    await expect(page.locator('#contenuProfilEtudiant .profil-contenu-body').first()).toBeVisible({ timeout: 30000 });
}

const sections = (page) => page.locator('#contenuProfilEtudiant [data-action="changerSectionProfil"]').evaluateAll((l) => l.map((b) => b.dataset.param));
/** Les libellés tracés et le nombre de points de chaque courbe : lus dans le graphique, pas dans la page. */
const courbes = (page, da) => page.evaluate((d) => {
    const c = document.getElementById('graphique-criteres-' + d);
    const g = c && window.Chart.getChart(c);
    return g ? { labels: g.data.labels, x: g.options.scales.x.title.text, courbes: g.data.datasets.map((s) => ({ nom: s.label, points: s.data.filter((v) => v !== null).length, dessinee: g.isDatasetVisible(g.data.datasets.indexOf(s)) && c.getBoundingClientRect().width > 100 })) } : null;
}, da);

async function sansDebordement(page, nom, cible) {
    if (CAPTURES) await page.addStyleTag({ content: '*, *::before { transition: none !important; }' });
    for (const largeur of [1180, 820]) {
        await page.setViewportSize({ width: largeur, height: CAPTURES ? 1300 : 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
        if (CAPTURES) for (const clair of [true, false]) {
            await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c);
                if (window.Chart) window.Chart.defaults.animation = false;
                // Les axes prennent la couleur du mode au moment du tracé.
                document.querySelectorAll('canvas[id^="graphique-criteres-"]').forEach((g) => window.creerGraphiqueCriteres(g.id, g.id.split('-').pop())); }, clair);
            await page.locator(cible).first().evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 260));
            await page.screenshot({ path: path.join(CAPTURES, nom + '-' + largeur + '-' + (clair ? 'clair' : 'sombre') + '.png') });
        }
    }
    await page.setViewportSize({ width: 1180, height: 900 });
}

test.describe('Profil selon la famille', () => {
    test.describe.configure({ timeout: 150000 });

    test('hybride : Productions s\'ouvre ; « Forces et défis » d\'abord, puis « Évolution » tracée au premier clic', async ({ page }) => {
        await entrerDansLaDemo(page);
        await choisir(page, 'GC_DEMO');
        await ouvrir(page, HYBRIDE);
        const ids = await sections(page);
        expect(ids.slice(0, 2)).toEqual(['productions', 'performance']);
        await expect(page.locator('#contenuProfilEtudiant .note-finale-section')).toContainText('Portfolio (');   // le cours de la démo a une production de ce type
        await page.locator('#contenuProfilEtudiant [data-action="changerSectionProfil"][data-param="performance"]').first().click();
        await expect(panneau(page, 'forces-defis')).toBeVisible();
        await expect(panneau(page, 'criteres')).toBeHidden();
        await expect(page.locator('.onglet-developpement-tab')).toHaveText([/Forces et défis/, /Évolution/]);
        await expect(panneau(page, 'forces-defis').locator('svg, canvas').first()).toBeVisible();   // le graphique polaire, dans un panneau visible
        await sansDebordement(page, 'hybride-forces', '.onglets-developpement');

        await page.locator('.onglet-developpement-tab[data-param="criteres"]').click();
        await expect.poll(async () => ((await courbes(page, HYBRIDE)) || { courbes: [] }).courbes.length).toBeGreaterThan(0);
        const g = await courbes(page, HYBRIDE);
        for (const c of g.courbes) { expect(c.points, c.nom).toBeGreaterThanOrEqual(3); expect(c.dessinee, c.nom).toBe(true); }
        await sansDebordement(page, 'hybride-evolution', '.onglets-developpement');
        // Le choix est gardé d'une personne à l'autre (S1).
        await ouvrir(page, 'DEMO005');
        await expect(panneau(page, 'criteres')).toBeVisible();
    });

    test('« Par standards » : Cibles s\'ouvre ; l\'évolution trace la cible qui a trois niveaux et nomme les autres', async ({ page }) => {
        await entrerDansLaDemo(page);
        await choisir(page, 'GC_DEMO_STD');
        const cible = await page.evaluate((da) => {
            const copie = (nom) => JSON.parse(JSON.stringify(db.getSync(cle(nom), [])));
            const poser = (nom, v) => db.setSync(cle(nom), v); // security-ok: fixture de test
            const conf = window.designerPratiqueActive().donnees.configuration;
            poser('echellesTemplates', copie('echellesTemplates').map((e) => (e.id === conf.echelleId
                ? Object.assign(e, { seuilSuffisance: e.niveaux[Math.max(1, e.niveaux.length - 3)].code, seuilMaitrise: e.niveaux[e.niveaux.length - 2].code }) : e)));
            const toutes = copie('inscriptionsCibles');
            const une = toutes.find((i) => i.type === 'inscription' && i.da === da && i.niveau);
            const codes = window.obtenirEchelleResolue(conf.echelleId).niveaux.map((n) => n.code).filter((c) => c !== conf.niveauSansDonnee);
            poser('inscriptionsCibles', toutes.concat([['2025-11-20', 'conversation', codes[codes.length - 1]], ['2025-11-27', 'observation', codes[0]]].map(([date, origine, niveau], i) =>
                Object.assign({}, une, { id: 'FICTIVE' + i, date, horodatage: date + 'T15:00:00.000Z', productionId: null, origine, niveau }))));
            return window.lireNiveauxDesCibles(da).cibles.find((c) => c.id === une.cibleId).etiquette;
        }, CIBLES);
        await ouvrir(page, CIBLES);
        expect((await sections(page)).slice(0, 4)).toEqual(['cibles', 'performance', 'traces', 'productions']);
        await sansDebordement(page, 'standards-ouverture', '#contenuProfilEtudiant');
        await page.locator('#contenuProfilEtudiant [data-action="changerSectionProfil"][data-param="performance"]').first().click();
        await expect(panneau(page, 'forces-defis')).toBeVisible();
        await sansDebordement(page, 'standards-forces', '.onglets-developpement');
        await page.locator('.onglet-developpement-tab[data-param="criteres"]').click();
        await expect.poll(async () => ((await courbes(page, CIBLES)) || { courbes: [] }).courbes.length).toBe(1);
        const g = await courbes(page, CIBLES);
        expect(g.courbes[0]).toEqual({ nom: cible, points: 3, dessinee: true });
        expect(g.x).toBe('Date et origine');
        expect(g.labels.slice(-2)).toEqual([['20 novembre', 'conversation'], ['27 novembre', 'observation']]);
        await expect(panneau(page, 'criteres').locator('[data-evolution-comptes]')).toContainText(/\S+\s: [012] sur 3( · |$)/);
        await sansDebordement(page, 'standards-evolution', '.onglets-developpement');
        // Une personne dont aucune cible n'a trois niveaux : la règle et les comptes, sans graphique.
        await ouvrir(page, '9700003');
        await expect(panneau(page, 'criteres').locator('[data-page-vide]')).toHaveText('L’évolution se trace à partir de trois niveaux inscrits à une même cible.');
        await expect(panneau(page, 'criteres').locator('canvas')).toHaveCount(0);
        await sansDebordement(page, 'standards-evolution-attente', '.onglets-developpement');
    });

    test('cumulative : Productions s\'ouvre, l\'ordre ne change pas ; hybride sans production « Portfolio » : les mots P4 et P8', async ({ page }) => {
        await entrerDansLaDemo(page);
        await choisir(page, 'GC_DEMO');
        await page.evaluate(() => {
            const copie = (nom) => JSON.parse(JSON.stringify(db.getSync(cle(nom), [])));
            const poser = (nom, v) => db.setSync(cle(nom), v); // security-ok: fixture de test
            poser('productions', copie('productions').filter((p) => p.type !== 'portfolio'));
        });
        await ouvrir(page, HYBRIDE);
        const carte = page.locator('#contenuProfilEtudiant .note-finale-section');
        await expect(carte).toContainText(/Artefacts retenus \(\d+ (meilleurs|plus récents)( |\S)*sur \d+ évalués\)|bloc|Sélection/);
        await expect(carte).not.toContainText('Portfolio (');
        await sansDebordement(page, 'mots-carte-de-la-note', '#contenuProfilEtudiant .note-finale-section');
        await page.evaluate(() => window.changerSectionProfil('mobilisation'));
        await expect(page.locator('#contenuProfilEtudiant')).toContainText(/Moyenne (pondérée )?des? \d+ |Performance des artefacts retenus/);
        await expect(page.locator('#contenuProfilEtudiant')).not.toContainText('maîtrise de standards');
        await sansDebordement(page, 'mots-engagement', '#contenuProfilEtudiant .profil-section-titre');

        await page.evaluate(() => {
            const copie = (nom) => JSON.parse(JSON.stringify(db.getSync(cle(nom), [])));
            const poser = (nom, v) => db.setSync(cle(nom), v); // security-ok: fixture de test
            poser('pratiquesConfigurables', copie('pratiquesConfigurables').concat([{ id: 'fictive-cumulative', nom: 'Cumulative fictive', type: 'sommative', dansBibliotheque: true,
                calcul_note: { methode: 'moyenne_ponderee' }, configuration: { approcheEvaluation: 'sommative' } }]));
            poser('groupesCours', copie('groupesCours').map((g) => (g.id === 'GC_DEMO' ? Object.assign(g, { pratiqueId: 'fictive-cumulative' }) : g)));
        });
        await ouvrir(page, 'DEMO005');
        const TABLE = ['productions', 'jugement', 'cibles', 'mobilisation', 'progression', 'performance', 'traces', 'accompagnement', 'travaux', 'rapport'];
        // L'ordre de la table, moins les sections que ce groupe n'a pas (le rendu suit le changement de personne).
        await expect.poll(async () => { const ids = await sections(page); return ids.length > 3 && ids.join() === TABLE.filter((id) => ids.includes(id)).join(); }).toBe(true);
        await page.evaluate(() => window.changerSectionProfil('productions'));
        await sansDebordement(page, 'cumulative-ouverture', '#contenuProfilEtudiant');
    });
});
