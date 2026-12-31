import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// UN NOUVEAU TRIMESTRE DANS UN CODEX EXISTANT — 30 DÉCEMBRE 2026 (1.318, vérification A6)
// =======================================================================
// L'ancien trimestre reste intact, la fiche ouverte se ferme, et une production reprise arrive avec sa grille, son échelle
// et sa cartouche (avant : « grille introuvable »). Données fictives.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const donnees = (page, k) => page.evaluate((n) => db.getSync(cle(n), null), k);
const visible = (ou, role, nom) => ou.getByRole(role, { name: nom, exact: true }).locator('visible=true').first();
const CRITERES = [{ id: 'CR_A', nom: 'Compréhension', ponderation: 60, type: 'holistique' }, { id: 'CR_B', nom: 'Structure', ponderation: 40, type: 'holistique' }];

async function ouvrir(page) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    const rappel = page.locator('#overlay-backup-reminder.actif');
    await page.addLocatorHandler(rappel, () => rappel.getByRole('button', { name: 'Plus tard' }).click());
    await page.clock.setFixedTime(new Date('2027-01-05T10:00:00'));
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    return erreurs;
}

async function creerTrimestre(page, session, dates) {
    await page.evaluate(() => window.naviguerVers('calendrier', 'trimestre'));
    const bloc = page.locator('#accordeon-gestion-trimestres');
    if (await bloc.evaluate((x) => x.classList.contains('ferme'))) await bloc.locator('.accordeon-header').click();
    if (!(await visible(page, 'button', 'Créer le trimestre').count())) await visible(page, 'button', '+ Nouveau trimestre').click();
    await page.locator('#v2-sessionTrimestre').selectOption({ label: session });
    await page.locator('#v2-anneeTrimestre').fill('2027');
    for (const [i, id] of ['debutTrimestre', 'finCours', 'finTrimestre'].entries()) await page.locator('#v2-' + id).fill(dates[i]);
    await visible(page, 'button', 'Créer le trimestre').click();
    await expect(page.locator('#selectTrimestreActif option:checked')).toHaveText(session + ' 2027');
}

const HIVER = ['2027-01-20', '2027-05-14', '2027-05-28'];
const AUTOMNE = ['2027-08-23', '2027-12-10', '2027-12-22'];

test('le premier trimestre créé au Cadre : la chaîne d’étapes et l’en-tête le disent aussitôt', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await creerTrimestre(page, 'Hiver', HIVER);
    await expect(page.locator('#barreConvergence .bc-etape').first()).toContainText('Actif');
    await expect(page.locator('#selectGroupeCoursHeader')).not.toContainText('Sélectionne un trimestre');
    expect(erreurs).toEqual([]);
});

test('une liste de trois colonnes (DA, nom, prénom) se lit au Cadre comme dans la démarche', async ({ page }) => {
    await ouvrir(page);
    const lues = await page.evaluate(() => [
        window.analyserListeEtudiantsCollee('2412001\tTremblay\tAlice\n2412002\tGagnon-Roy\tBéatrice'),
        window.analyserListeEtudiantsCollee('DA;Nom;Prénom\n2412001;Tremblay;Alice'),
        window.analyserListeEtudiantsCollee('Tremblay\tAlice\t2412001')   // une autre place : rien d'inventé
    ].map((l) => l.map((f) => [f.da, f.nom, f.prenom, f.groupe])));
    expect(lues).toEqual([
        [['2412001', 'Tremblay', 'Alice', '00001'], ['2412002', 'Gagnon-Roy', 'Béatrice', '00001']],
        [['2412001', 'Tremblay', 'Alice', '00001']],
        []
    ]);
});

test('nouveau trimestre : l’ancien intact, la fiche fermée, la production reprise avec sa grille, son échelle et sa cartouche', async ({ page }) => {
    test.setTimeout(60000);
    const erreurs = await ouvrir(page);
    await creerTrimestre(page, 'Hiver', HIVER);
    await expect.poll(async () => ((await donnees(page, 'echellesTemplates')) || []).length).toBeGreaterThan(0);
    await page.evaluate(async (criteres) => {
        const ech = JSON.parse(JSON.stringify(db.getSync(cle('echellesTemplates'), [])[0]));
        await db.set('cours', [{ id: 'COURS_X', codeCours: '601-101-MQ', nomCours: 'Écriture et littérature' }]);
        await db.set(cle('echellesTemplates'), db.getSync(cle('echellesTemplates'), []).concat([Object.assign(ech, { id: 'ECH_X', nom: 'Mon échelle' })]));
        await db.set(cle('grillesTemplates'), db.getSync(cle('grillesTemplates'), []).concat([{ id: 'GR_X', nom: 'Ma grille', criteres }]));
        await db.set(cle('cartouches_GR_X'), [{ id: 'CA_1', nom: 'Une autre', grilleId: 'GR_X', criteres, niveaux: [], commentaires: {} },
            { id: 'CA_X', nom: 'Ma cartouche', grilleId: 'GR_X', echelleId: 'ECH_X', criteres, niveaux: [], commentaires: { CR_A_M: 'Bien vu.' } }]);
        await db.set(cle('productions'), [{ id: 'PR_X', titre: 'Analyse 1', type: 'travail', ponderation: 40, coursId: 'COURS_X', dansBibliotheque: true,
            dateEcheance: '2027-02-10', grilleId: 'GR_X', echelleId: 'ECH_X', cartoucheId: 'CA_X', objectif: 'Analyser', tache: 'Analyse' }]);
    }, CRITERES);
    await page.evaluate(() => window.naviguerVers('conception', 'productions'));
    await page.locator('#menuProductions').selectOption({ value: 'PR_X' });
    await expect(page.locator('#formulaireProduction')).toBeVisible();
    const hiver = () => page.evaluate(() => JSON.stringify(db.keysSync().filter((k) => k.startsWith('h2027_')).sort().map((k) => [k, db.getSync(k, null)])));
    const avant = await hiver();

    await creerTrimestre(page, 'Automne', AUTOMNE);
    await page.evaluate(() => window.naviguerVers('conception', 'productions'));
    await expect(page.locator('#formulaireProduction'), 'la fiche du trimestre quitté est fermée').toBeHidden();

    await visible(page.locator('#conception-productions'), 'button', 'Consulter la bibliothèque').click();
    const fenetre = page.locator('#modalBibliothequeProductions');
    await fenetre.locator('summary', { hasText: 'Importer depuis un autre trimestre' }).click();
    const trimestres = page.locator('#selectTrimestreImport');
    await expect(trimestres).not.toContainText('D emo');
    await trimestres.selectOption({ value: 'h2027_productions' });
    await expect(page.locator('#selectCoursImportProductions option')).toHaveText(['Tous les cours', '601-101-MQ']);
    await fenetre.getByRole('button', { name: 'Tout importer' }).click();
    await visible(page, 'button', 'Importer').click();
    await fenetre.getByRole('button', { name: /Utiliser dans ce trimestre/ }).first().click();

    await expect.poll(async () => ((await donnees(page, 'productions')) || []).length).toBe(1);
    await expect.poll(async () => (await donnees(page, 'productions'))[0].grilleId).not.toBe('GR_X');
    const p = (await donnees(page, 'productions'))[0];
    expect(p.dateEcheance).toBeNull();
    const grille = (await donnees(page, 'grillesTemplates')).find((g) => g.id === p.grilleId);
    expect(grille.criteres.map((c) => [c.nom, c.ponderation])).toEqual([['Compréhension', 60], ['Structure', 40]]);
    const echelle = (await donnees(page, 'echellesTemplates')).find((e) => e.id === p.echelleId);
    expect(echelle.nom).toBe('Mon échelle');
    const cartouche = (await donnees(page, 'cartouches_' + p.grilleId)).find((c) => c.id === p.cartoucheId);
    expect([cartouche.nom, cartouche.commentaires.CR_A_M, cartouche.echelleId]).toEqual(['Ma cartouche', 'Bien vu.', p.echelleId]);
    expect(await hiver(), 'l’ancien trimestre n’a pas bougé').toBe(avant);
    expect(erreurs).toEqual([]);
});
