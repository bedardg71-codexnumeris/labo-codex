import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// « DÉTRUIRE CE DOSSIER » DANS UN TRIMESTRE ACTIF CLOS (25 déc. 2026, décision de Grégoire, 14 h 58 : « oui »).
//
// Mesuré le même jour : la garde du mode archive (index.html) gelait le bouton `.btn-supprimer` de la page, donc le
// geste ne s'offrait pas dès que le trimestre actif était clos. Un dossier d'aide n'est PAS une donnée du trimestre
// (`dossiersService` est une clé globale) : le détruire reste possible, comme le veut la fin de vie des dossiers.
// Ce banc mène le geste AU BOUT par de vrais touchers (`click()` de Playwright juge qui reçoit le pointeur ; `el.click()`
// et `fill()` ne voient pas la garde) : bouton de la page, choix de l'offre, mot à écrire au clavier, bouton rouge.
// Données fictives. Témoin : sans `ouvert-au-trimestre-clos` sur le bloc du bouton, le premier toucher échoue.

test('⭐ trimestre actif clos : « Détruire ce dossier » se mène au bout au toucher', async ({ page }) => {
    test.setTimeout(90000);
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 30000 });

    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-ortho-vue').click();
    await page.locator('#rencontres-dateDebut').fill('2026-08-24');
    await page.locator('#rencontres-dateFin').fill('2026-12-18');
    await page.locator('#rencontres-nomService').fill('Aide en lecture (fictif)');
    await page.locator('#rencontres-eleves').fill('Zoé Tremblay-Fictif');
    await page.locator('[data-action="creerMonService"]').click();
    await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
    const vue = page.locator('#orthopedagogie-hote');
    await vue.locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: 'Zoé' })
        .locator('[data-action="VueOrthopedagogie.ouvrirDossier"]').click();
    await vue.locator('#ortho-btn-fermer-episode').click();
    await vue.locator('#ortho-form-fermer button[data-action="VueOrthopedagogie.fermerEpisode"]').first().click();
    await vue.locator('#ortho-btn-detruire-dossier').waitFor({ timeout: 5000 });

    // Le trimestre actif devient clos.
    const clos = await page.evaluate(async () => {
        const t = window.db.getSync('trimestres', []);
        const a = t.find((x) => x.actif) || t[0];
        a.archive = true;
        await window.db.set('trimestres', t);
        window.mettreAJourBandeauArchive();
        return document.body.classList.contains('mode-archive') && !document.body.classList.contains('mode-ecriture-temp');
    });
    expect(clos, 'le trimestre actif est clos, sans permission d’écriture').toBe(true);
    const avant = await page.evaluate(() => JSON.stringify(window.db.getSync('dossiersService', null)));
    expect(avant).toContain('Tremblay-Fictif');

    // 1. Le bouton de la page reçoit le toucher.
    await vue.locator('#ortho-btn-detruire-dossier').click({ timeout: 3000 });
    // 2. L'offre du fichier anonymisé : on refuse le fichier, par un vrai toucher sur le choix.
    await page.locator('#overlay-ui-dialogue').waitFor({ timeout: 5000 });
    await page.locator('#ui-dialogue-choix-1').click({ timeout: 3000 });
    await page.locator('#overlay-ui-dialogue .modal-actions .btn-principal').click({ timeout: 3000 });
    // 3. Le mot à écrire, au toucher puis au clavier.
    await page.waitForFunction(() => !!document.getElementById('ui-dialogue-saisie'), null, { timeout: 5000 });
    await page.locator('#ui-dialogue-saisie').click({ timeout: 3000 });
    await page.keyboard.type('détruire');
    // 4. Le bouton rouge.
    await page.locator('#overlay-ui-dialogue .modal-actions .btn-supprimer').click({ timeout: 3000 });

    await page.waitForFunction(() => JSON.stringify(window.db.getSync('dossiersService', null)).indexOf('dossiersDetruits') !== -1
        && !document.getElementById('ortho-btn-detruire-dossier'), null, { timeout: 8000 });
    const apres = await page.evaluate(() => window.db.getSync('dossiersService', null));
    const services = Object.values(apres.services);
    expect(services.length).toBe(1);
    expect(services[0].dossiers.length, 'le dossier est parti').toBe(0);
    expect(services[0].dossiersDetruits.length, 'la trace sans nom est posée').toBe(1);
    expect(JSON.stringify(services[0].dossiersDetruits), 'la trace ne porte pas le nom').not.toContain('Tremblay');

    // Le reste de la page d'un trimestre clos demeure gelé : la garde n'est ouverte que pour ce geste.
    const gele = await page.evaluate(() => {
        const b = document.createElement('button');
        b.className = 'btn btn-supprimer';
        document.body.appendChild(b);
        const pe = getComputedStyle(b).pointerEvents;
        b.remove();
        return pe;
    });
    expect(gele, 'un bouton de suppression ordinaire reste gelé').toBe('none');
});
