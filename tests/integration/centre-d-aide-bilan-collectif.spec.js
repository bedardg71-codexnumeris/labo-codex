import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 11 déc. 2026 — CENTRE D'AIDE, LOT G : LE BILAN DU TRIMESTRE, DEPUIS UN ESPACE VIDE.
//
// Plan : plans de travail/PLAN-2026-12-10-centre-d-aide.md (lot G). Rapport :
// plans de travail/RAPPORT-2026-12-11-centre-d-aide-bilan-collectif.md.
//
// Une accompagnatrice crée son centre d'aide, un besoin, un cours, ouvre deux dossiers, y inscrit trois séances et une
// intervention, puis ouvre « Bilan ». Joué à 1180 et à 820 px. Ce que le banc tient :
//   - l'onglet « Bilan » paraît dans le bandeau du centre d'aide, sans deuxième rangée ;
//   - les chiffres à l'écran sont ceux de ce qu'elle vient d'inscrire ; aucun nom d'élève n'y paraît ;
//   - « Copier le bilan » met au presse-papiers le texte que l'écran montre (lignes et tabulations) ;
//   - rien n'est écrit par l'écran ni par la copie ; aucune erreur en console, aucun débordement, boutons d'au moins 44 px.
// Le calcul lui-même est tenu par tests/unit/centre-d-aide-bilan-collectif-2026-12-11.test.js.
//
// CE QUE CE BANC NE COUVRE PAS : le vrai presse-papiers de WebKit et de l'iPad (il est doublé ici : à juger sur le Mac) ;
// le collage dans un traitement de texte. Élèves, cours, besoin et intervention fictifs.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const ELEVES = 'Zoé Tremblay-Fictif\n9990002 ; Inventé ; Yan';
const CAPTURES = process.env.ORTHO_CAPTURES || '';

const capture = async (page, nom) => { if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: true }); };
const vue = (page) => page.locator('#orthopedagogie-hote');
const stock = (page) => page.evaluate(() => JSON.stringify(window.db.getSync('dossiersService', null)));

async function tientDansLaLargeur(page) {
    const mesure = await page.evaluate(() => ({
        deborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        dehors: Array.from(document.querySelectorAll('#orthopedagogie-hote *')).filter((el) => el.offsetParent !== null && el.getBoundingClientRect().right > window.innerWidth + 0.5)
            .map((el) => el.tagName + '.' + el.className).slice(0, 5),
        petits: Array.from(document.querySelectorAll('#orthopedagogie-hote button')).filter((b) => b.offsetParent !== null && Math.round(b.getBoundingClientRect().height) < 44)
            .map((b) => b.textContent.trim() + ' : ' + Math.round(b.getBoundingClientRect().height))
    }));
    expect(mesure.deborde).toBeLessThanOrEqual(0);
    expect(mesure.dehors).toEqual([]);
    expect(mesure.petits).toEqual([]);
}

async function seance(page, texte) {
    await vue(page).locator('#ortho-btn-seance').click();
    await vue(page).locator('#ortho-seance-description').fill(texte);
    await vue(page).locator('.ortho-formulaire .btn-principal').click();
    await expect(vue(page).locator('.ortho-seance-description', { hasText: texte })).toBeVisible();
}

for (const largeur of [{ nom: '1180', width: 1180, height: 820 }, { nom: '820', width: 820, height: 1180 }]) {
    test.describe(`Centre d'aide, bilan du trimestre — à ${largeur.nom} px de large`, () => {
        test.use({ viewport: { width: largeur.width, height: largeur.height } });

        test('deux élèves, trois séances : l\'écran les compte, « Copier le bilan » en donne le texte, rien n\'est écrit', async ({ page }) => {
            const erreurs = [];
            const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
            page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
            page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
            await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
            await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
            await page.goto(indexHtml);
            await attendreApplication(page);

            // Le centre d'aide, par le menu (la porte de l'accueil change de nom d'un lot à l'autre).
            await page.locator('#entete-menu-bouton').click();
            await page.locator('#menu-ortho-vue').click();
            await page.locator('input[name="rencontres-typeService"][value="centre-aide"]').check();
            await page.locator('#rencontres-dateDebut').fill('2026-08-24');
            await page.locator('#rencontres-dateFin').fill('2026-12-18');
            await page.locator('#rencontres-nomService').fill('Aide en lecture (fictif)');
            await page.locator('#rencontres-eleves').fill(ELEVES);
            await page.locator('[data-action="creerMonService"]').click();
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);

            // Avant toute séance : l'onglet est là, et l'écran dit qu'il n'y a rien à compter.
            const ongletBilan = page.locator('#ortho-navigation').getByRole('button', { name: 'Bilan', exact: true });
            await ongletBilan.click();
            await expect(vue(page).locator('.ortho-page')).toHaveAttribute('data-ortho-ecran', 'bilan');
            await expect(ongletBilan).toHaveAttribute('aria-current', 'page');
            await expect(vue(page).locator('.ortho-vide')).toHaveText('Aucune séance inscrite ce trimestre : le bilan se remplira avec tes premières séances.');
            await expect(vue(page).locator('#ortho-btn-copier-bilan')).toHaveCount(0);
            await expect(page.locator('#ortho-sous-navigation button:visible')).toHaveCount(0);

            // Un besoin, un cours.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Réglages du service' }).click();
            await vue(page).locator('#ortho-btn-processus').click();
            await vue(page).locator('#ortho-processus-nom').fill('Comprendre le texte (fictif)');
            await vue(page).locator('[data-action="VueOrthopedagogie.enregistrerProcessus"]').click();
            await page.locator('#ortho-sous-navigation').getByRole('button', { name: 'Cours' }).click();
            await vue(page).locator('#ortho-btn-cours').click();
            await vue(page).locator('#ortho-cours-nom').fill('101 (fictif)');
            await vue(page).locator('[data-action="VueOrthopedagogie.enregistrerCours"]').click();

            // Zoé : cours 101, une intervention rattachée au besoin, deux séances.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
            await vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: 'Zoé Tremblay-Fictif' }).locator('[data-action="VueOrthopedagogie.ouvrirDossier"]').click();
            await vue(page).locator('#ortho-cours-eleve').selectOption({ label: '101 (fictif)' });
            await vue(page).locator('#ortho-btn-intervention').click();
            await vue(page).locator('#ortho-intervention-nom').fill('Lecture guidée (fictif)');
            await vue(page).locator('#ortho-intervention-besoins input[type="checkbox"]').check();
            await vue(page).locator('.ortho-formulaire .btn-principal').click();
            await expect(vue(page).locator('.ortho-intervention-nom')).toHaveText('Lecture guidée (fictif)');
            await seance(page, 'Première rencontre (fictive).');
            await seance(page, 'Deuxième rencontre (fictive).');
            // Yan : aucun cours choisi, une séance.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
            await vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: 'Yan' }).locator('[data-action="VueOrthopedagogie.ouvrirDossier"]').click();
            await seance(page, 'Rencontre de Yan (fictive).');

            // Le bilan.
            const avant = await stock(page);
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Bilan', exact: true }).click();
            await expect(vue(page).locator('#ortho-t-bilan')).toHaveText(/^Bilan du trimestre : \S/);
            const rangees = (cle) => vue(page).locator(`[data-bilan="${cle}"] tbody tr`).evaluateAll((trs) => trs.map((tr) => [...tr.children].map((c) => c.textContent.trim())));
            expect(await rangees('ensemble')).toEqual([['Étudiant·es rencontré·es', '2'], ['Séances', '3']]);
            expect(await rangees('seances')).toEqual([['1', '1'], ['2', '1'], ['3', '0'], ['4', '0'], ['5', '0'], ['6 et plus', '0']]);
            expect(await rangees('cours')).toEqual([['101 (fictif)', '1'], ['Cours non précisé', '1']]);
            expect(await rangees('besoins')).toEqual([['Comprendre le texte (fictif)', '1', '1']]);
            expect(await rangees('interventions')).toEqual([['Lecture guidée (fictif)', '1', '1']]);
            const ecran = await vue(page).innerText();
            for (const nom of ['Tremblay', 'Zoé', 'Yan', 'Inventé', '9990002']) expect(ecran, `le bilan ne nomme personne (« ${nom} »)`).not.toContain(nom);
            await tientDansLaLargeur(page);
            await capture(page, `bilan-${largeur.nom}-1-ecran`);

            // « Copier le bilan » : le presse-papiers reçoit les mêmes chiffres, en lignes et tabulations.
            // WebKit ne connaît pas la permission « clipboard-write » de Playwright : le presse-papiers est doublé, comme
            // dans retroaction-760-759-observations-et-copie et palette-retroaction-compacte (retouche du 11 déc. 2026, règle 18).
            await page.evaluate(() => {
                window.__copiesBilan = [];
                Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__copiesBilan.push(t); return Promise.resolve(); } } });
            });
            await vue(page).locator('#ortho-btn-copier-bilan').click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Bilan copié. Colle-le dans ton document : il s\'y range en tableau.');
            expect(await page.evaluate(() => window.__copiesBilan.length), 'une seule écriture au presse-papiers').toBe(1);
            const colle = await page.evaluate(() => window.__copiesBilan[0]);
            const lignes = colle.split('\n');
            expect(lignes[0]).toMatch(/^Bilan du trimestre : \S/);
            expect(lignes[1]).toBe('Aide en lecture (fictif)');
            expect(colle).toContain('\nÉtudiant·es rencontré·es\t2\nSéances\t3\n');
            expect(colle).toContain('\nCours\tÉtudiant·es\n101 (fictif)\t1\nCours non précisé\t1\n');
            expect(colle).toContain('\nBesoin\tÉtudiant·es\tInterventions\nComprendre le texte (fictif)\t1\t1\n');
            for (const nom of ['Tremblay', 'Zoé', 'Yan', 'Inventé', '9990002']) expect(colle).not.toContain(nom);
            await expect(vue(page).locator('#ortho-bilan-texte')).toHaveCount(0);
            await capture(page, `bilan-${largeur.nom}-2-copie`);

            // L'écran et la copie n'ont rien écrit.
            expect(await stock(page)).toBe(avant);
            expect(erreurs).toEqual([]);
        });
    });
}
