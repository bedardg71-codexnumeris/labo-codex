import { test, expect } from '@playwright/test';
import path from 'node:path';
import { entrerDansLaDemo } from './harness/parcours-de-comparaison.js';

// PROFIL : LES PAGES VIDES DISENT CE QUI LES REMPLIRAIT (30 déc. 2026 ; dépistage selon la pratique, lot 1).
// Rapport : plans de travail/RAPPORT-2026-12-30-pages-vides-du-profil.md. Tout se joue dans la démo (données fictives) :
// le groupe « Par standards » tel quel (V3, et P1b depuis #1420), puis vidé de ses cibles (V2) ; l'autre groupe ramené au cas de départ,
// une pratique cumulative et deux productions en points, sans grille (V1).
// Les règles sont en Vitest (tests/unit/profil-pages-vides-2026-12-30.test.js).
// L'absence d'appel différé du graphique y est éprouvée en faisant avancer l'horloge ; ici, seulement son absence à l'écran.
// CAPTURES_PAGES_VIDES=<dossier> : les captures des cas, à 1180 et 820 px, clair et sombre.

const CAPTURES = process.env.CAPTURES_PAGES_VIDES || '';
const panneau = (page, id) => page.locator('.onglet-developpement-panel[data-panel="' + id + '"]');

/** Les données de la démo, réglées sur le cas voulu ; rend le DA (fictif) d'un·e élève du groupe. */
async function preparer(page, cas) {
    const gc = cas === 'V1' ? 'GC_DEMO' : 'GC_DEMO_STD';
    await page.selectOption('#selectGroupeCoursHeader', gc);
    await expect.poll(() => page.evaluate(() => (db.getSync('groupeCoursActif', null) || {}).id)).toBe(gc);
    await page.evaluate((c) => {
        const copie = (nom) => JSON.parse(JSON.stringify(db.getSync(cle(nom), [])));
        const poser = (nom, v) => db.setSync(cle(nom), v); // security-ok: fixture de test
        if (c === 'V1') {
            poser('pratiquesConfigurables', copie('pratiquesConfigurables').concat([{ id: 'fictive-cumulative', nom: 'Cumulative fictive', type: 'sommative', dansBibliotheque: true,
                calcul_note: { methode: 'moyenne_ponderee' }, configuration: { approcheEvaluation: 'sommative' } }]));
            poser('groupesCours', copie('groupesCours').map((g) => (g.id === 'GC_DEMO' ? Object.assign(g, { pratiqueId: 'fictive-cumulative' }) : g)));
            const productions = ['Test fictif', 'Analyse fictive'].map((titre, i) => ({ id: 'FICTIVE' + i, titre, type: 'travail', ponderation: 20, grilleId: '', coursId: 'demo-cours', dateEcheance: '2025-10-0' + (i + 1) }));
            poser('productions', productions);
            poser('evaluationsSauvegardees', obtenirEtudiantsCoursActif().flatMap((e) => productions.map((p, i) => ({ id: 'EV' + i + e.da, etudiantDA: e.da, groupe: e.groupe, coursId: 'demo-cours',
                productionId: p.id, productionNom: p.titre, grilleId: null, criteres: [], sansGrille: true, statutRemise: 'evalue', statutIntegrite: 'recevable', verrouillee: true, noteFinale: 72 + i, dateEvaluation: '2025-10-0' + (i + 1) + 'T15:00:00.000Z' }))));
        }
        if (c === 'V2') {
            const id = window.designerPratiqueActive().donnees.configuration.ensembleCiblesId;
            poser('ensemblesCibles', copie('ensemblesCibles').map((e) => (e.id === id ? Object.assign(e, { cibles: [] }) : e)));
        }
    }, cas);
    return page.evaluate(() => obtenirEtudiantsCoursActif()[0].da);
}

async function ouvrirLeProfil(page, da, onglet) {
    await page.evaluate(({ d, o }) => {
        window.afficherSection('suivi');
        window.afficherSousSection('suivi-profil');
        window.afficherProfilComplet(d);
        window.changerSectionProfil('performance');
        window.changerOngletDeveloppement(o, d);
    }, { d: da, o: onglet });
    await expect(panneau(page, onglet)).toBeVisible({ timeout: 30000 });
}

const CAS = [
    ['V1', /par critère ou par cible d’apprentissage\..*dans la note du cours\.$/, /par critère ou par cible d’apprentissage\..*dans la note du cours\.$/],
    ['V2', /Elle se remplit quand la pratique du groupe a des cibles/, /Elle se remplit quand la pratique du groupe a des cibles/],
    ['P1b', /^L’évolution se trace à partir de trois niveaux inscrits à une même cible\.$/, /^Les niveaux sont inscrits\. Avec un seuil minimal/]
];

test.describe('Profil : les pages vides', () => {
    test.describe.configure({ timeout: 120000 });

    for (const [cas, critere, force] of CAS) {
        test(cas + ' : « Critères » et « Forces et défis » le disent, sans graphique ni débordement', async ({ page }) => {
            const erreurs = [];
            page.on('console', (m) => { if (m.type() === 'error' && /Graphique Critères|creerGraphiqueCriteres/.test(m.text())) erreurs.push(m.text()); });
            page.on('pageerror', (e) => erreurs.push(e.message));
            await entrerDansLaDemo(page);
            if (CAPTURES) await page.addStyleTag({ content: '*, *::before { transition: none !important; animation: none !important; }' });
            const da = await preparer(page, cas);
            await page.evaluate(() => { const vrai = window.creerGraphiqueCriteres; window.__traces = 0; window.creerGraphiqueCriteres = (...a) => { window.__traces++; return vrai(...a); }; });
            for (const [onglet, mots, classe] of [['criteres', critere, '[data-page-vide]'], ['forces-defis', force, cas === 'P1b' ? '[data-sans-seuils]' : '[data-page-vide]']]) {
                await ouvrirLeProfil(page, da, onglet);
                await expect(panneau(page, onglet).locator(classe)).toHaveCount(1);
                await expect(panneau(page, onglet).locator(classe)).toHaveText(mots);
                await expect(panneau(page, onglet).locator('canvas')).toHaveCount(0);
                for (const largeur of [1180, 820]) {
                    await page.setViewportSize({ width: largeur, height: 820 });
                    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
                    if (CAPTURES) for (const clair of [true, false]) {
                        await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c); }, clair);
                        await page.locator('.onglets-developpement').evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 260));
                        await page.screenshot({ path: path.join(CAPTURES, cas + '-' + onglet + '-' + largeur + '-' + (clair ? 'clair' : 'sombre') + '.png') });
                    }
                }
                await page.setViewportSize({ width: 1180, height: 820 });
            }
            expect(await page.evaluate(() => window.__traces)).toBe(0);
            expect(erreurs).toEqual([]);
        });
    }

    test('V4 : sous le choix d’une grille, sauf pour un portfolio, et dans l’éditeur de grille', async ({ page }) => {
        await entrerDansLaDemo(page);
        await page.selectOption('#selectGroupeCoursHeader', 'GC_DEMO');
        const note = page.locator('#noteCriteresRepris');
        if (CAPTURES) await page.addStyleTag({ content: '*, *::before { transition: none !important; animation: none !important; }' });
        const capturer = async (cible, nom) => {
            if (!CAPTURES) return;
            for (const largeur of [1180, 820]) for (const clair of [true, false]) {
                await page.setViewportSize({ width: largeur, height: 820 });
                await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c); }, clair);
                await cible.evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 420));
                await page.screenshot({ path: path.join(CAPTURES, nom + '-' + largeur + '-' + (clair ? 'clair' : 'sombre') + '.png') });
            }
            await page.setViewportSize({ width: 1180, height: 820 });
        };
        await page.evaluate(() => naviguerVers('conception', 'productions'));
        const menu = page.locator('#menuProductions');
        const id = (type) => page.evaluate((t) => db.getSync(cle('productions'), []).find((p) => p.type === t).id, type);
        await menu.selectOption(await id('portfolio'));
        await expect(page.locator('#noteGrille')).toBeVisible();
        await expect(note).toBeHidden();
        await menu.selectOption(await id('artefact-portfolio'));
        await expect(note).toBeVisible();
        await expect(note).toHaveText('Des critères repris d\'une production à l\'autre, ou reliés à un même objectif, permettent de suivre leur évolution.');
        await capturer(note, 'V4-production');

        await page.evaluate(() => naviguerVers('conception', 'grille-criteres'));
        const grille = page.locator('#menuGrilles');
        await grille.selectOption(await page.evaluate(() => db.getSync(cle('grillesTemplates'), [])[0].id));
        await expect(page.locator('#noteCriteresReprisGrille')).toBeVisible();
        await capturer(page.locator('#noteCriteresReprisGrille'), 'V4-grille');
    });
});
