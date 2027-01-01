import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { repondreEtCreer } from './harness/questions-de-la-pratique.js';

// =======================================================================
// DEUX GROUPES D'UN MÊME COURS — 30 DÉCEMBRE 2026 (1.318, vérifications A2 (reprise), A7 et A8)
// =======================================================================
// Le même nom de cours, tapé pour un deuxième groupe, ajoute « gr. 2 » au cours : les productions servent aux deux, la
// pratique et les notes restent à chacun. Les notes attendues sont calculées à la main. Noms fictifs.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const donnees = (page, k) => page.evaluate((n) => db.getSync(cle(n), null), k);
const aller = (page, ecran) => page.evaluate((e) => window.VueSimple.aller(e), ecran);
const bouton = (ou, nom) => ou.getByRole('button', { name: nom, exact: true }).locator('visible=true').first();
const CLASSE = '#section-simple-classe';
const RESULTATS = '#section-simple-resultats';

async function ouvrir(page) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    const rappel = page.locator('#overlay-backup-reminder.actif');
    await page.addLocatorHandler(rappel, () => rappel.getByRole('button', { name: 'Plus tard' }).click());
    await page.clock.setFixedTime(new Date('2027-01-21T10:00:00'));
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    return erreurs;
}

async function classe(page, nom, liste, combien) {
    await aller(page, 'classe');
    const nouveau = page.locator(`${CLASSE} [data-action="VueSimple.nouveauGroupe"]`);
    if (await nouveau.count()) await nouveau.click();
    await page.locator('#vs-nom-cours').fill(nom);
    await page.locator('#vs-liste').fill(liste);
    await bouton(page.locator(CLASSE), 'Créer ma classe').click();
    await expect(page.locator(`${CLASSE} .vs-succes`)).toHaveText(`Classe créée : ${combien}.`);
}

async function hybride(page) {
    await aller(page, 'pratique');
    await bouton(page, 'Choisir l’hybride').click();
    await page.locator('#vs-hybride-reprise').check();
    await repondreEtCreer(page);
    await expect(page.locator('#vs-hybride-creer')).toHaveCount(0);
}

async function cumulative(page) {
    await aller(page, 'pratique');
    await bouton(page, 'Choisir la cumulative').click();
    await repondreEtCreer(page);
    await expect(page.locator('#section-simple-pratique')).toContainText('Aucun jeton.');
}

async function production(page, nom, date, points) {
    await bouton(page.locator(RESULTATS), '+ Production').click();
    await page.locator('#vs-production-nom').fill(nom);
    await page.locator('#vs-production-date').fill(date);
    await page.locator('#vs-production-points').fill(points);
    await page.locator('[data-action="VueSimple.ajouterProduction"]').click();
    await expect(page.locator(`${RESULTATS} thead`)).toContainText(nom);
}

const laCase = async (page, da, titre) => {
    const id = (await donnees(page, 'productions')).find((p) => p.titre === titre).id;
    return page.locator(`${RESULTATS} .tn-case[data-da="${da}"][data-production="${id}"]`);
};

async function inscrire(page, da, titre, points, reprise) {
    await (await laCase(page, da, titre)).click();
    if (reprise) await bouton(page, 'Inscrire une reprise').click();
    await page.keyboard.type(points);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect(await laCase(page, da, titre)).toBeVisible();
}

const note = (page, nom) => page.locator(`${RESULTATS} tbody tr`, { hasText: nom }).locator('td').last();

test('deux groupes d’un cours, deux pratiques : les notes restent à chacun, et une reprise change la note', async ({ page }) => {
    test.setTimeout(90000);
    const erreurs = await ouvrir(page);
    await classe(page, 'Philosophie', '2412001\tTremblay\tAlice\n2412002\tRoy\tBéa', '2 étudiant·es');
    await cumulative(page);
    await classe(page, 'philosophie', '2412011\tCôté\tCarl\n2412012\tLavoie\tDia', '2 étudiant·es');
    const groupes = await donnees(page, 'groupesCours');
    expect(groupes.map((g) => g.groupeNum)).toEqual(['1', '2']);
    expect(groupes[0].coursId).toBe(groupes[1].coursId);
    await expect(page.locator('#selectGroupeCoursHeader')).toContainText('Philosophie · gr. 2');
    await hybride(page);

    await aller(page, 'resultats');
    await production(page, 'Texte 1', '2027-02-10', '20');
    await production(page, 'Texte 2', '2027-03-10', '30');
    // Carl 12/20 et 24/30 : 36 sur 50, 72. Dia 10/20 et 15/30 : 25 sur 50, 50.
    for (const [da, t1, t2] of [['2412011', '12', '24'], ['2412012', '10', '15']]) { await inscrire(page, da, 'Texte 1', t1); await inscrire(page, da, 'Texte 2', t2); }
    await expect(note(page, 'Carl Côté')).toHaveText(/^72/);
    await expect(note(page, 'Dia Lavoie')).toHaveText(/^50/);
    // Le meilleur des deux compte. Carl reprend à 18 : 42 sur 50, 84. Dia reprend à 12, moins bien que 15 : rien ne baisse.
    await inscrire(page, '2412011', 'Texte 1', '18', true);
    await inscrire(page, '2412012', 'Texte 2', '12', true);
    await expect(note(page, 'Carl Côté')).toHaveText(/^84/);
    await expect(note(page, 'Dia Lavoie')).toHaveText(/^50/);

    // Le groupe 1 a les mêmes colonnes, ses propres résultats et aucune reprise. Alice 20 et 15 : 35 sur 50, 70. Béa 10/20 seul : 50.
    await page.locator(`${RESULTATS} select`).first().selectOption({ label: 'Philosophie · groupe 1' });
    await expect(page.locator(`${RESULTATS} tbody`)).toContainText('Alice Tremblay');
    await expect(page.locator(`${RESULTATS} tbody`)).not.toContainText('Carl');
    await inscrire(page, '2412001', 'Texte 1', '20'); await inscrire(page, '2412001', 'Texte 2', '15'); await inscrire(page, '2412002', 'Texte 1', '10');
    await expect(note(page, 'Alice Tremblay')).toHaveText(/^70/);
    await expect(note(page, 'Béa Roy')).toHaveText(/^50/);

    // Un troisième groupe se ravise : les productions des deux autres ne l'en empêchent pas ; un groupe qui a des résultats, oui.
    await classe(page, 'Philosophie', '2412021\tFortin\tInès', '1 étudiant·e');
    await cumulative(page);
    await expect(bouton(page, 'Changer de famille')).toBeVisible();
    await page.locator('#section-simple-pratique select').first().selectOption({ label: 'Philosophie · groupe 2' });
    await expect(page.locator('#section-simple-pratique')).toContainText('ne change plus de famille');

    // Un horaire créé au Cadre va au groupe-cours de son numéro, et à lui seul.
    await page.evaluate(() => window.naviguerVers('calendrier', 'trimestre'));
    const bloc = page.locator('#accordeon-horaire');
    if (await bloc.evaluate((x) => x.classList.contains('ferme'))) await bloc.locator('.accordeon-header').click();
    await bouton(page, '+ Nouvel horaire').click();
    await page.locator('#v2-hor-groupeAssocie').selectOption({ value: '00003' });
    await page.locator('#v2-hor-nom').fill('Mardi matin');
    await bouton(page, 'Créer l\'horaire').click();
    await expect.poll(async () => (await donnees(page, 'groupesCours')).map((g) => !!g.horaireId)).toEqual([false, false, true]);
    await expect(page.locator('#selectGroupeCoursHeader')).toContainText('Mardi matin');
    expect(erreurs).toEqual([]);
});

test('deux cours, et deux groupes sans nom de cours : rien ne se confond', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await classe(page, 'Philosophie', '2412001\tTremblay\tAlice', '1 étudiant·e');
    await classe(page, 'Éthique', '2412011\tCôté\tCarl', '1 étudiant·e');
    await classe(page, '', '2412021\tFortin\tInès', '1 étudiant·e');
    await classe(page, '', '2412031\tPoirier\tNoé', '1 étudiant·e');
    const groupes = await donnees(page, 'groupesCours');
    expect(new Set(groupes.map((g) => g.coursId)).size).toBe(4);
    const entete = await page.locator('#selectGroupeCoursHeader optgroup').first().locator('option').allInnerTexts();
    expect(new Set(entete).size, entete.join(' / ')).toBe(4);
    expect(erreurs).toEqual([]);
});
