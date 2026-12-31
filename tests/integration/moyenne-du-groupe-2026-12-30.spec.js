import { test, expect } from '@playwright/test';
import path from 'node:path';
import { entrerDansLaDemo } from './harness/parcours-de-comparaison.js';

// LA MOYENNE DU GROUPE ET LA PROGRESSION REPLIÉE (30 déc. 2026, #1423 ; dépistage, lot 5).
// Rapport : plans de travail/RAPPORT-2026-12-30-moyenne-du-groupe.md. Tout se joue dans la démo (données fictives). Les règles sont
// en Vitest (tests/unit/moyenne-du-groupe-2026-12-30.test.js). CAPTURES_LOT_5=<dossier> : les captures, 1180 et 820 px, clair et sombre.

const CAPTURES = process.env.CAPTURES_LOT_5 || '';
const contenu = (page) => page.locator('#contenuProfilEtudiant');

async function ouvrir(page, da, section) {
    await page.evaluate(([d, s]) => {
        window.afficherSection('suivi');
        window.afficherSousSection('suivi-profil');
        window.afficherProfilComplet(d);
        window.changerSectionProfil(s);
    }, [da, section]);
    await expect(contenu(page).locator('.profil-contenu-body').first()).toBeVisible();
    // L'arrivée au profil le redessine après 100 ms (navigation.js) : en repartir plus tôt y ramène.
    await page.waitForFunction(() => !window._profilAutoChargement);
}

async function mesurer(page, nom, cible) {
    if (CAPTURES) await page.addStyleTag({ content: '*, *::before { transition: none !important; }' });
    for (const largeur of [1180, 820]) {
        await page.setViewportSize({ width: largeur, height: CAPTURES ? 1300 : 900 });
        await expect.poll(() => page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth))).toBe(0);
        if (CAPTURES) for (const clair of [true, false]) {
            await page.evaluate((c) => document.body.classList.toggle('mode-clair', c), clair);
            await page.locator(cible).first().evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 260));
            await page.screenshot({ path: path.join(CAPTURES, nom + '-' + largeur + '-' + (clair ? 'clair' : 'sombre') + '.png') });
        }
    }
    await page.setViewportSize({ width: 1180, height: 900 });
}

const das = (page) => page.evaluate(() => obtenirEtudiantsCoursActif().map((e) => e.da));

test.describe('La moyenne du groupe', () => {
    test.describe.configure({ timeout: 150000 });

    test('la case de Suivi › Dépistage : éteinte au départ ; allumée, la moyenne par travail et la générale, égale à l\'en-tête de la liste', async ({ page }) => {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        await page.setViewportSize({ width: 1180, height: 900 });
        await entrerDansLaDemo(page);
        const [da] = await das(page);
        await ouvrir(page, da, 'productions');
        await expect(contenu(page)).not.toContainText('groupe :');

        await page.evaluate(() => { window.afficherSection('suivi'); window.afficherSousSection('suivi-depistage'); });
        const reglage = page.getByRole('checkbox', { name: 'Moyenne du groupe' });
        await expect(reglage).not.toBeChecked();
        await reglage.check();
        await expect.poll(() => page.evaluate(() => obtenirPreference('afficherMoyenneDuGroupe'))).toBe(true);
        await mesurer(page, 'reglage', '#v2-pref-moyenne-groupe');

        await ouvrir(page, da, 'productions');
        const moyennes = contenu(page).locator('td .u-texte-gris', { hasText: /^groupe : [\d,]+\s%$/ });
        expect(await moyennes.count()).toBeGreaterThan(5);
        await mesurer(page, 'productions', '#contenuProfilEtudiant table');

        // La générale, avant d'avoir ouvert la liste.
        await ouvrir(page, da, 'accompagnement');
        const ligne = contenu(page).locator('p', { hasText: 'Performance (P) :' });
        await expect(ligne).toHaveText(/^Performance \(P\) : [\d,]+\s% · groupe : \d+\s%$/);
        const generale = (await ligne.textContent()).split('groupe : ')[1].trim();
        await mesurer(page, 'contexte', '#contenuProfilEtudiant .profil-section-titre-sous');
        await page.evaluate(() => { window.afficherSousSection('suivi-liste'); window.afficherListeEtudiantsConsultation(); });
        await expect(page.locator('#moy-p')).toHaveText('moy=' + generale);

        // Elle se garde au rechargement du panneau, et s'éteint.
        await page.evaluate(() => window.afficherSousSection('suivi-depistage'));
        await expect(reglage).toBeChecked();
        await reglage.uncheck();
        await ouvrir(page, da, 'productions');
        await expect(contenu(page)).not.toContainText('groupe :');
        expect(erreurs).toEqual([]);
    });

    test('« Progression temporelle ACP » au bas d\'« Engagement ACP » : fermée, puis dessinée à la bonne largeur ; fermer, rouvrir, changer d\'élève, au clavier', async ({ page }) => {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        await page.setViewportSize({ width: 1180, height: 900 });
        await entrerDansLaDemo(page);
        const [da, autre] = await page.evaluate(() => obtenirEtudiantsCoursActif().map((e) => e.da).filter((d) => obtenirSnapshotsEtudiant(d).length > 0));
        expect(autre).toBeTruthy();
        await ouvrir(page, da, 'mobilisation');
        await expect(contenu(page).locator('[data-param="progression"]')).toHaveCount(0);
        const bouton = contenu(page).getByRole('button', { name: 'Progression temporelle ACP' });
        const canvas = contenu(page).locator('canvas[data-progression]');
        /** Le graphique existe et remplit son cadre. */
        const dessine = () => canvas.evaluate((c) => {
            const g = Chart.getChart(c);
            const cadre = c.parentElement.getBoundingClientRect().width;
            return !!g && g.width > cadre * 0.85 && g.width <= cadre && g.data.datasets.length > 0;
        });
        await expect(bouton).toHaveAttribute('aria-expanded', 'false');
        await expect(canvas).toBeHidden();
        expect(await canvas.evaluate((c) => !!Chart.getChart(c))).toBe(false);

        await bouton.focus();
        await page.keyboard.press('Enter');
        await expect(bouton).toHaveAttribute('aria-expanded', 'true');
        await expect.poll(dessine).toBe(true);
        await mesurer(page, 'progression', '#section-progression-acp');
        await expect.poll(dessine).toBe(true);

        // Fermée, la fenêtre change de largeur ; rouverte, le graphique suit.
        await bouton.click();
        await expect(canvas).toBeHidden();
        await page.setViewportSize({ width: 820, height: 900 });
        await bouton.click();
        await expect.poll(dessine).toBe(true);
        await bouton.click();
        await page.evaluate(() => window.dispatchEvent(new CustomEvent('themeChanged')));   // redessiné pendant qu'il est caché
        await bouton.click();
        await expect.poll(dessine).toBe(true);

        // Un autre élève : la section repart fermée, son graphique est le sien.
        await ouvrir(page, autre, 'mobilisation');
        await expect(bouton).toHaveAttribute('aria-expanded', 'false');
        await bouton.click();
        await expect(canvas).toHaveAttribute('data-progression', autre);
        await expect.poll(dessine).toBe(true);

        // ↻ #1424 : la case des graphiques est retirée ; un ancien « éteint » enregistré ne cache plus la section.
        await page.evaluate(() => window.definirPreference('afficherGraphiques', false));
        await ouvrir(page, da, 'mobilisation');
        await expect(bouton).toHaveCount(1);
        await expect(contenu(page)).toContainText('Assiduité');
        expect(erreurs).toEqual([]);
    });

    test('« Par standards » : la moyenne générale vient des cibles', async ({ page }) => {
        await entrerDansLaDemo(page);
        await page.selectOption('#selectGroupeCoursHeader', 'GC_DEMO_STD');
        await expect.poll(() => page.evaluate(() => (db.getSync('groupeCoursActif', null) || {}).id)).toBe('GC_DEMO_STD');
        await page.evaluate(() => window.definirPreference('afficherMoyenneDuGroupe', true));
        // Une personne dont la note se calcule, une autre dont la note est en attente.
        const [avec, sans] = await page.evaluate(() => {
            const l = obtenirEtudiantsCoursActif().map((e) => [e.da, noteDuCoursAffichee(e.da, calculerTousLesIndices(e.da))]);
            return [l.find((x) => x[1] !== null)[0], l.find((x) => x[1] === null)[0]];
        });
        await ouvrir(page, avec, 'accompagnement');
        await expect(contenu(page)).toContainText(/Performance \(P\) : [\d,]+\s% · groupe : \d+\s%/);
        await ouvrir(page, sans, 'accompagnement');
        await expect(contenu(page)).not.toContainText('· groupe :');
    });
});
