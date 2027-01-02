import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { repondreEtCreer } from './harness/questions-de-la-pratique.js';

// =======================================================================
// LA PRATIQUE AVANT LA LISTE, EN VUE CONCISE — 2 JANVIER 2027 (constat de Grégoire)
// =======================================================================
// Sans groupe, « Ta pratique » demandait la liste d'étudiant·es et s'arrêtait là. Le nom du cours suffit maintenant ; un cours
// déjà dans la banque (`cours`, celle de la vue détaillée) s'offre, d'un trimestre à l'autre. Noms fictifs.
// Captures : CAPTURES_DEMARCHES=<dossier>.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = process.env.CAPTURES_DEMARCHES || '';
const capture = async (page, nom) => { if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, nom + '.png') }); };
const PRATIQUE = '#simple-pratique-contenu';
const lire = (page, k) => page.evaluate((n) => db.getSync(n, null), k);
const duTrimestre = (page, k) => page.evaluate((n) => db.getSync(cle(n), null), k);
const aller = (page, ecran) => page.evaluate((e) => window.VueSimple.aller(e), ecran);
const continuer = (page) => page.locator(PRATIQUE).getByRole('button', { name: 'Continuer', exact: true });

async function ouvrir(page, cours = [], jour = '2027-01-04') {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    const rappel = page.locator('#overlay-backup-reminder.actif');
    await page.addLocatorHandler(rappel, () => rappel.getByRole('button', { name: 'Plus tard' }).click());
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.setFixedTime(new Date(`${jour}T10:00:00`));
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    if (cours.length) await page.evaluate((c) => db.setSync('cours', c), cours);
    return erreurs;
}

test('le nom du cours suffit ; la liste arrive plus tard dans le même groupe, la pratique reste', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await aller(page, 'pratique');
    await expect(page.locator(PRATIQUE)).toContainText('ta liste d’étudiant·es viendra plus tard');
    await expect(page.locator('#vs-pratique-cours-choix')).toHaveCount(0);
    await capture(page, 'premier-cours');

    await continuer(page).click();
    await expect(page.locator(`${PRATIQUE} [role="alert"]`)).toHaveText('Donne un nom à ton cours.');
    expect(await lire(page, 'cours') || []).toEqual([]);

    await page.locator('#vs-pratique-cours').fill('Écologie <b>1</b>');
    await continuer(page).click();
    await page.locator(PRATIQUE).getByRole('button', { name: 'Choisir la cumulative' }).click();
    await repondreEtCreer(page);
    await expect.poll(async () => (await duTrimestre(page, 'groupesCours'))[0].pratiqueId).toBeTruthy();
    const [groupe] = await duTrimestre(page, 'groupesCours');
    expect(await duTrimestre(page, 'groupeEtudiants') || []).toEqual([]);

    await aller(page, 'classe');
    await page.locator('#vs-liste').fill('9990001, Albatros, Ada\n9990002, Baobab, Boréal');
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    const groupes = await duTrimestre(page, 'groupesCours');
    expect(groupes.map((g) => [g.id, g.pratiqueId])).toEqual([[groupe.id, groupe.pratiqueId]]);
    expect((await duTrimestre(page, 'groupeEtudiants')).map((e) => e.coursId)).toEqual([groupe.coursId, groupe.coursId]);
    expect((await lire(page, 'cours')).map((c) => c.nomCours)).toEqual(['Écologie <b>1</b>']);
    expect(erreurs).toEqual([]);
});

test('un cours d’un trimestre passé s’offre et se reprend, sans doublon ; ni service ni nom d’office au menu', async ({ page }) => {
    const erreurs = await ouvrir(page, [
        { id: 'C_LIT', codeCours: '601-FIC', nomCours: 'Littérature fictive', nature: 'cours' },
        { id: 'C_BIO', codeCours: '', nomCours: 'Biologie <i>fictive</i>', nature: 'cours' },
        { id: 'C_AIDE', nomCours: 'Centre fictif', nature: 'service' }, { id: 'C_DEF', nomCours: 'Mon cours 2', nature: 'cours' }]);
    await aller(page, 'pratique');
    const menu = page.locator('#vs-pratique-cours-choix');
    await expect(menu.locator('option')).toHaveText(['Nouveau cours', '601-FIC Littérature fictive', 'Biologie <i>fictive</i>']);
    await expect(page.locator('#vs-pratique-cours')).toBeVisible();
    await capture(page, 'cours-connus');
    await menu.selectOption('C_LIT');
    await expect(page.locator('#vs-pratique-cours')).toBeHidden();
    await capture(page, 'cours-choisi');
    await continuer(page).click();
    await expect(page.locator(PRATIQUE).getByRole('button', { name: 'Choisir la cumulative' })).toBeVisible();
    await capture(page, 'choix-de-la-pratique');
    expect((await duTrimestre(page, 'groupesCours')).map((g) => g.coursId)).toEqual(['C_LIT']);
    expect((await lire(page, 'cours')).length).toBe(4);
    expect(erreurs).toEqual([]);
});

test('une seule banque : un cours nommé ici est au menu de la vue détaillée, puis s’offre à « Ta classe »', async ({ page }) => {
    await ouvrir(page);
    await aller(page, 'pratique');
    await page.locator('#vs-pratique-cours').fill('Géologie fictive');
    await continuer(page).click();
    await expect(page.locator(PRATIQUE).getByRole('button', { name: 'Choisir la cumulative' })).toBeVisible();
    await page.evaluate(() => window.chargerDropdownCoursV2());
    await expect(page.locator('#v2-selectCours option', { hasText: 'Géologie fictive' })).toHaveCount(1);

    await aller(page, 'classe');
    await page.locator('#section-simple-classe [data-action="VueSimple.nouveauGroupe"]').click();
    await page.locator('#vs-nom-cours-choix').selectOption({ label: 'Géologie fictive' });
    await page.locator('#vs-liste').fill('9990003, Cèdre, Cléo');
    await page.locator('#section-simple-classe').getByRole('button', { name: 'Créer ma classe' }).click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    const groupes = await duTrimestre(page, 'groupesCours');
    expect(groupes.map((g) => g.groupeNum)).toEqual(['1', '2']);
    expect(new Set(groupes.map((g) => g.coursId)).size).toBe(1);
    expect((await lire(page, 'cours')).length).toBe(1);
});

test('sans trimestre actif, l’écran le demande : préparer l’hiver en décembre range la pratique à l’hiver', async ({ page }) => {
    const erreurs = await ouvrir(page, [], '2026-12-10');
    await page.evaluate(() => window.AccueilDemarches && window.DemarcheGrille.aller());
    await expect(page.locator('#demarche-grille-cours-trimestre option')).toHaveText(['Automne 2026', 'Hiver 2027', 'Été 2027']);
    await aller(page, 'pratique');
    const menu = page.locator('#vs-pratique-cours-trimestre');
    await expect(menu).toHaveValue('a2026');
    await menu.selectOption({ label: 'Hiver 2027' });
    await page.locator('#vs-pratique-cours').fill('Écologie fictive');
    await capture(page, 'trimestre');
    await continuer(page).click();
    await expect(page.locator(PRATIQUE).getByRole('button', { name: 'Choisir la cumulative' })).toBeVisible();
    expect((await lire(page, 'trimestres')).map((t) => [t.id, t.nom, t.actif])).toEqual([['h2027', 'Hiver 2027', true]]);
    expect((await lire(page, 'h2027_groupesCours')).length).toBe(1);
    await aller(page, 'classe');
    await expect(page.locator('#vs-nom-cours-trimestre')).toHaveCount(0);
    expect(erreurs).toEqual([]);
});
