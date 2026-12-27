import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// LES CARTES DE L'ENSEIGNEMENT SELON LE MOMENT (25 déc. 2026, lot B, visé pour la 1.304)
// =======================================================================
//
// Dans la démo (automne 2025), l'horloge du navigateur posée à chacun des moments : les trois cartes sous l'agenda
// changent de titre, entre deux trimestres aussi (lot D, 27 déc. 2026). L'accueil n'écrit rien. À la fin des
// cours, « Notes à regarder » nomme des élèves : à la bascule en anonymisation, plus aucun de ces prénoms.
// Les règles et les mots sont éprouvés par tests/unit/accueil-cartes-enseignement-2026-12-25.test.js.

async function ouvrirLaDemo(page, quand) {
    await page.clock.setFixedTime(new Date(quand));
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(() => activerModeDemo());
    await page.waitForFunction(() => document.body.classList.contains('mode-demo') || localStorage.length > 0);
    await page.reload();
    await attendreApplication(page);
    await page.evaluate(() => naviguerVers('accueil'));
    await expect(page.locator('#auj-b3')).toBeAttached();
}

const titres = (page) => page.evaluate(() => ['auj-b1', 'auj-b2', 'auj-b3'].map((id) => document.getElementById(id).textContent.trim()));
const carte = (page, id) => page.evaluate((i) => document.getElementById(i).parentElement.textContent.replace(/\s+/g, ' ').trim(), id);

const MOMENTS = [
    ['une semaine de cours (29 oct. 2025)', '2025-10-29T10:00:00', ['Aujourd’hui', 'Tes productions', 'À surveiller cette semaine']],
    ['une semaine sans cours (14 oct. 2025)', '2025-10-14T10:00:00', ['Aujourd’hui', 'Tes productions', 'Pour le retour']],
    ['de la fin des cours à la remise des notes (17 déc. 2025)', '2025-12-17T10:00:00', ['Aujourd’hui', 'Ce qu’il reste à évaluer', 'Notes à regarder avant la remise']],
    // Lot D (27 déc. 2026). Le trimestre de la démo ne dit pas sa saison dans son nom : des mots sans saison.
    ['entre deux trimestres (5 janv. 2026)', '2026-01-05T10:00:00', ['Aujourd’hui', 'Pour terminer le trimestre', 'Pour préparer le prochain trimestre']]
];

for (const [nom, quand, attendus] of MOMENTS) {
    test(`les trois cartes de l’accueil, ${nom}`, async ({ page }) => {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(String(e)));
        await ouvrirLaDemo(page, quand);
        expect(await titres(page)).toEqual(attendus);
        // Lecture seule : redessiner l'accueil ne change aucune clé du stockage.
        const empreinte = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k).length])));
        const avant = await empreinte();
        await page.evaluate(() => { window.AccueilAujourdhui.generer(); return window.db.flush(); });
        expect(await empreinte()).toBe(avant);
        expect(erreurs).toEqual([]);
    });
}

test('entre deux trimestres : « Clore » attend sans bouton, et « Faire ton bilan » ouvre Labo › Bilan sans rien écrire', async ({ page }) => {
    await ouvrirLaDemo(page, '2026-01-05T10:00:00');
    expect(await carte(page, 'auj-b1')).toContain('Ton trimestre est terminé.');
    const terminer = page.locator('.auj-bloc').nth(1);
    await expect(terminer.locator('.auj-ligne-titre')).toHaveText(['Faire ton bilan', 'Ajouter l’appréciation', 'Clore le trimestre']);
    await expect(terminer.locator('.auj-ligne').nth(2)).toContainText('Possible une fois le prochain trimestre créé et activé');
    await expect(terminer.locator('.auj-ligne').nth(2).locator('button')).toHaveCount(0);
    const trimestres = () => page.evaluate(() => JSON.stringify(window.db.getSync('trimestres')));
    const avant = await trimestres();
    await terminer.getByRole('button', { name: 'Ouvrir' }).click();
    await expect(page.locator('#section-labo')).toBeVisible();
    expect(await trimestres()).toBe(avant);
});

test('une semaine de cours : la séance du jour, « Au programme » et les présences', async ({ page }) => {
    await ouvrirLaDemo(page, '2025-10-29T10:00:00');
    const aujourdhui = await carte(page, 'auj-b1');
    expect(aujourdhui).toContain('Mercredi 29 octobre');
    expect(aujourdhui).toContain('Au programme');
    expect(aujourdhui).toMatch(/Séance \d+ sur \d+\./);
    await expect(page.locator('.auj-bloc').first().getByRole('button', { name: 'Saisir les présences' })).toBeVisible();
});

test('à la fin des cours, « Notes à regarder » : en anonymisation, plus aucun des prénoms affichés', async ({ page }) => {
    await ouvrirLaDemo(page, '2025-12-17T10:00:00');
    expect(await carte(page, 'auj-b1')).toMatch(/Tes cours sont terminés\.\s*Il reste \d+ jours avant la remise des notes, le /);
    const prenoms = await page.evaluate(() => [...document.getElementById('auj-b3').parentElement.querySelectorAll('.auj-ligne-titre')]
        .map((e) => e.textContent.trim().split(/\s+/)[0]).filter(Boolean));
    test.skip(!prenoms.length, 'aucun élève dans « Notes à regarder » à cette date du pack démo');
    await page.evaluate(() => changerMode('anonymisation'));
    await expect(page.locator('body')).toHaveAttribute('data-mode', 'anonymisation');
    const apres = await carte(page, 'auj-b3');
    expect(apres).toContain('Notes à regarder avant la remise');
    // Le nom anonyme d'un·e élève peut porter le même prénom que son nom de démo (« Castor Jovial » devient « Castor
    // Juste ») : la carte doit montrer les noms anonymes, et aucun prénom que l'anonymisation a retiré.
    const anonymes = await page.evaluate(() => obtenirEtudiantsCoursActif().map((e) => e.prenom));
    const affiches = await page.evaluate(() => [...document.getElementById('auj-b3').parentElement.querySelectorAll('.auj-ligne-titre')]
        .map((e) => e.textContent.trim().split(/\s+/)[0]));
    expect(affiches.length).toBe(prenoms.length);
    for (const prenom of affiches) expect(anonymes, `« ${prenom} » n’est pas un nom anonyme`).toContain(prenom);
    const retires = [...new Set(prenoms)].filter((p) => !anonymes.includes(p));
    expect(retires.length).toBeGreaterThan(0);
    for (const prenom of retires) expect(apres, `« ${prenom} » encore affiché en anonymisation`).not.toContain(prenom);
});
