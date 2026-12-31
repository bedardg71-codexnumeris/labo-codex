import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// « METTRE TA CLASSE EN PLACE », À L'ACCUEIL — 30 DÉCEMBRE 2026 (js/demarche-classe.js)
// =======================================================================
// La liste et les dates (l'écran de « Construire une note », prêté), l'horaire, les premières présences.
// Noms fictifs. Captures : CAPTURES_DEMARCHES=<dossier>.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = process.env.CAPTURES_DEMARCHES || '';
const capture = async (page, nom) => { if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, nom + '.png'), fullPage: true }); };
const ID = 'mettre-ta-classe-en-place';

async function ouvrir(page, { quand = '2026-09-16T12:00:00', largeur = 1180, clair = false } = {}) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    const rappel = page.locator('#overlay-backup-reminder.actif');
    await page.addLocatorHandler(rappel, () => rappel.getByRole('button', { name: 'Plus tard' }).click());
    await page.clock.setFixedTime(new Date(quand));
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    await page.evaluate(([c, id]) => { document.body.classList.toggle('mode-clair', c); window.AccueilDemarches.basculer(id); window.afficherSection('accueil'); }, [clair, ID]);
    return erreurs;
}
const bloc = (page) => page.locator(`[data-demarche="${ID}"]`);
const ecran = (page) => page.locator('#section-demarche-classe');
const bouton = (ou, nom) => ou.getByRole('button', { name: nom, exact: true });
const coches = (page) => page.locator('[data-dg-chaine]').locator('visible=true').locator('.bc-etape').evaluateAll((n) => n.map((b) => b.classList.contains('bc-complet')));

async function creerLaClasse(page, dates = ['2026-08-24', '2026-12-11', '2026-12-22']) {
    for (const [i, c] of ['dateDebut', 'finCours', 'finTrimestre'].entries()) if (dates[i]) await ecran(page).locator('#vs-date-' + c).fill(dates[i]);
    await ecran(page).locator('#vs-liste').fill('9990001, Albatros, Ada\n9990002, Baobab, Boréal');
    await bouton(ecran(page), 'Créer ma classe').click();
    await expect(ecran(page).locator('.vs-succes')).toBeVisible();
}
async function remplirLaSeance(page, i, jour, debut, fin) {
    await page.locator('#dc-jour-' + i).selectOption(jour);
    await page.locator('#dc-debut-' + i).fill(debut);
    await page.locator('#dc-fin-' + i).fill(fin);
    await page.locator('#dc-fin-' + i).blur();
}

test('de la liste aux premières présences ; « Construire une note » voit la même classe', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await capture(page, 'k-accueil');
    await bouton(bloc(page), 'Coller ma liste').click();
    await expect(ecran(page).locator('.vc-tete .vs-chaine')).toHaveCount(0);
    await capture(page, 'k-classe');
    await creerLaClasse(page);
    await expect.poll(() => coches(page)).toEqual([true, false, false]);
    await capture(page, 'k-classe-faite');

    await bouton(ecran(page), 'Étape suivante : ton horaire').click();
    await expect(page.locator('#demarche-classe-liste')).toBeHidden();
    await remplirLaSeance(page, 0, 'Lundi', '08:00', '09:50');
    await expect(page.locator('#dc-periodes-0')).toHaveValue('2');
    await bouton(ecran(page), 'Ajouter une séance').click();
    await expect(page.locator('#dc-debut-0')).toHaveValue('08:00');
    await bouton(ecran(page), 'Enregistrer l’horaire').click();
    await expect(ecran(page).getByRole('alert')).toContainText('Séance 2 : il manque');
    await remplirLaSeance(page, 1, 'Mercredi', '13:00', '16:00');
    await page.locator('#dc-periodes-1').fill('2');
    await page.locator('#dc-debut-1').fill('13:05');
    await page.locator('#dc-debut-1').blur();
    await expect(page.locator('#dc-periodes-1')).toHaveValue('2');   // un nombre écrit à la main reste
    await capture(page, 'k-horaire');
    await bouton(ecran(page), 'Enregistrer l’horaire').click();
    await expect(ecran(page)).toContainText('Mercredi, 13:05 à 16:00');
    await capture(page, 'k-horaire-fait');
    const range = await page.evaluate(() => {
        const g = db.getSync('groupeCoursActif'), h = db.getSync(cle('horaires'));
        const s = window.obtenirSeancesCompletesDuGroupe(g.id);
        return { n: h.length, lie: db.getSync(cle('groupesCours'))[0].horaireId === h[0].id && g.horaireId === h[0].id, nom: h[0].nom, premieres: Object.keys(s).filter((d) => s[d].length).sort().slice(0, 3) };
    });
    expect(range).toEqual({ n: 1, lie: true, nom: 'Lun 08:00, Mer 13:05', premieres: ['2026-08-24', '2026-08-26', '2026-08-31'] });

    await bouton(ecran(page), 'Étape suivante : tes premières présences').click();
    await capture(page, 'k-presences');
    await bouton(ecran(page), 'Prendre les présences').click();
    await expect(page.locator('#suivi-saisie > .dg-tete .bc-etape')).toHaveCount(3);
    await expect(page.locator('#date-cours')).toHaveValue('2026-09-16');
    await capture(page, 'k-saisie');
    await page.locator('#btnVerrouillerSaisiePresences').click();
    await expect.poll(() => coches(page)).toEqual([true, true, true]);
    await page.locator('.dg-tete .bc-etape').nth(2).click();
    await expect(ecran(page)).toContainText('Ta classe est en place.');
    await capture(page, 'k-fini');
    await bouton(ecran(page), 'Voir l’assiduité du groupe').click();
    await expect(page.locator('#suivi-groupe')).toBeVisible();

    // Repliée à l'accueil ; l'écran « Ta classe » est revenu à « Construire une note », avec sa chaîne à elle.
    await page.evaluate(() => window.afficherSection('accueil'));
    await expect(bloc(page).locator('.aud-maillon.aud-etape--faite')).toHaveCount(3);
    await page.evaluate(() => { window.AccueilDemarches.basculer('construire-une-note'); window.VueSimple.aller('classe'); });
    await expect(page.locator('#section-simple-classe #simple-classe-contenu')).toContainText('Albatros');
    await expect(page.locator('#section-simple-classe .vs-chaine .bc-etape')).toHaveCount(4);
    expect(erreurs).toEqual([]);
});

test('sans dates, avant le premier cours, un horaire en place : chaque écran dit ce qui manque et n’écrit rien', async ({ page }) => {
    const erreurs = await ouvrir(page, { quand: '2026-08-10T12:00:00' });
    await page.evaluate(() => window.DemarcheClasse.aller('horaire'));
    await expect(ecran(page)).toContainText('Il manque ta classe.');
    await bouton(ecran(page), 'Coller ma liste').click();
    await creerLaClasse(page, []);
    await expect.poll(() => coches(page)).toEqual([false, false, false]);
    await page.evaluate(() => window.DemarcheClasse.aller('horaire'));
    await expect(ecran(page)).toContainText('Il manque les dates de ton trimestre.');
    await bouton(ecran(page), 'Coller ma liste').click();
    for (const [c, d] of [['dateDebut', '2026-08-24'], ['finCours', '2026-12-11'], ['finTrimestre', '2026-12-22']]) { await page.locator('#vs-date-' + c).fill(d); await page.locator('#vs-date-' + c).blur(); }
    await expect.poll(() => coches(page)).toEqual([true, false, false]);
    await page.evaluate(() => window.DemarcheClasse.aller('presences'));
    await expect(ecran(page)).toContainText('Il manque ton horaire.');
    await bouton(ecran(page), 'Poser l’horaire').click();
    await remplirLaSeance(page, 0, 'Mardi', '10:00', '12:00');
    await bouton(ecran(page), 'Enregistrer l’horaire').click();
    await expect(ecran(page)).toContainText('Mardi, 10:00 à 12:00');
    // Un horaire en place n'est jamais réécrit d'ici.
    expect(await page.evaluate(() => window.creerHoraireDuGroupeV2(db.getSync('groupeCoursActif').id, [{ jour: 'Jeudi', heureDebut: '08:00', heureFin: '10:00', nombrePeriodes: 2, local: '' }]))).toBe(false);
    expect(await page.evaluate(() => db.getSync(cle('horaires')).length)).toBe(1);
    await bouton(ecran(page), 'Modifier dans le Cadre').click();
    await expect(page.locator('#accordeon-horaire')).not.toHaveClass(/ferme/);
    await expect(page.locator('#v2-hor-seance-0-debut')).toHaveValue('10:00');
    await expect(page.locator('#calendrier-trimestre > .dg-tete .bc-etape')).toHaveCount(3);
    await capture(page, 'k-cadre');
    await page.locator('.dg-tete .bc-etape').nth(2).click();
    await expect(ecran(page)).toContainText('Ton premier cours est le 25 août 2026.');
    expect(erreurs).toEqual([]);
});

test('quitter une date en appuyant plus bas : la date s’écrit, rien ne bouge sous le doigt, le clic compte', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await bouton(bloc(page), 'Coller ma liste').click();
    await creerLaClasse(page, []);
    await page.addStyleTag({ content: '* { overflow-anchor: none !important; }' });   // Chromium rattrape un écran qui bouge, pas Safari
    const volet = ecran(page).locator('details.vs-ajout'), cible = volet.locator('summary');
    await cible.scrollIntoViewIfNeeded();
    // Les dates sont posées, pas encore annoncées : la première phrase, celle qui pousse la page, arrivera pendant l'appui.
    await page.evaluate(() => Object.entries({ dateDebut: '2026-08-24', finCours: '2026-12-11', finTrimestre: '2026-12-22' }).forEach(([c, d]) => { document.getElementById('vs-date-' + c).value = d; }));
    let b = null;   // appuyer une fois la page posée
    await expect.poll(async () => { const avant = b && b.y; b = await cible.boundingBox(); return !!b && b.y === avant; }, { intervals: [250] }).toBe(true);
    await page.mouse.move(b.x + b.width / 2, b.y + 4);
    await page.mouse.down();
    await page.locator('#vs-date-finTrimestre').evaluate((n) => n.dispatchEvent(new Event('change', { bubbles: true })));
    const y = await cible.evaluate((n) => new Promise((ok) => setTimeout(() => ok(n.getBoundingClientRect().y), 150)));
    expect(Math.abs(y - b.y)).toBeLessThan(1);
    await page.mouse.up();
    await expect(volet).toHaveAttribute('open', '');
    await expect.poll(() => coches(page)).toEqual([true, false, false]);
    expect(erreurs).toEqual([]);
});

for (const [largeur, clair] of [[1180, false], [820, true], [390, true]]) {
    test(`rien ne déborde à ${largeur} px, chaque bouton a 44 px`, async ({ page }) => {
        await ouvrir(page, { largeur, clair });
        const juger = async (nom) => {
            expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
            expect(await page.evaluate(() => [...document.querySelectorAll('#demarche-classe-contenu :is(button, select, input)')].filter((b) => b.checkVisibility() && b.offsetHeight < 44).map((b) => b.textContent || b.id))).toEqual([]);
            await capture(page, `${nom}-${largeur}`);
        };
        await bouton(bloc(page), 'Coller ma liste').click(); await juger('k-classe');
        await creerLaClasse(page);
        await bouton(ecran(page), 'Étape suivante : ton horaire').click();
        await remplirLaSeance(page, 0, 'Lundi', '08:00', '09:50');
        await bouton(ecran(page), 'Ajouter une séance').click(); await juger('k-horaire');
        await bouton(ecran(page), 'Retirer la séance 2').click();
        await bouton(ecran(page), 'Enregistrer l’horaire').click();
        await expect(ecran(page)).toContainText('Lundi, 08:00 à 09:50'); await juger('k-horaire-fait');
        await bouton(ecran(page), 'Étape suivante : tes premières présences').click(); await juger('k-presences');
    });
}
