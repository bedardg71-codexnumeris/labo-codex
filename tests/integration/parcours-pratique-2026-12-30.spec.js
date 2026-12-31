/**
 * Le dixième parcours, « Choisir ta pratique de notation » (js/parcours-pratique.js), joué à l'écran.
 * « Je regarde » : les chiffres que les bulles nomment sont ceux que l'application affiche, et rien n'est écrit dans les vraies données.
 * « Nous faisons » : le refus sans classe, la pratique créée par l'assistant, l'application au cours, « Continuer sans l'appliquer ».
 */
import { test, expect } from '@playwright/test';
import { entrerDansLaDemo } from './harness/parcours-de-comparaison.js';
import { ouvrirEspaceVide, capture, mettreLaClasseEnPlace } from './harness/classe-de-banc.js';
import { repondreALaQuestionDeLEchelle } from './harness/nous-faisons-evaluer-de-banc.js';

const CAPTURES = process.env.CAPTURES_PRATIQUE || '';
const bulle = (page) => page.locator('#parcours-bulle');
const titre = (page, t) => expect(bulle(page)).toContainText(t, { timeout: 15000 });
/** La bulle est montrée (la page a fini de défiler jusqu'à la section), puis la capture. */
async function capturer(page, nom) {
    await expect(bulle(page)).not.toHaveClass(/est-en-attente/);
    await capture(page, CAPTURES, nom);
}
const suivant = (page) => bulle(page).getByRole('button', { name: 'Suivant' }).click();
/** La bulle ne sort pas de l'écran et ne coupe pas son texte. */
async function bulleEntiere(page) {
    await expect(bulle(page)).not.toHaveClass(/est-en-attente/);
    const m = await bulle(page).evaluate((b) => { const r = b.getBoundingClientRect(); return { h: r.top, b: r.bottom, g: r.left, d: r.right, H: innerHeight, L: innerWidth }; });
    expect(m.h).toBeGreaterThanOrEqual(0); expect(m.g).toBeGreaterThanOrEqual(0);
    expect(m.b).toBeLessThanOrEqual(m.H); expect(m.d).toBeLessThanOrEqual(m.L);
}

for (const [largeur, hauteur, sombre] of [[1180, 820, false], [820, 1180, true]]) {
    test(`« Je regarde », ${largeur} × ${hauteur} : les trois groupes, les chiffres des bulles`, async ({ page }) => {
        test.setTimeout(120000);
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        await page.setViewportSize({ width: largeur, height: hauteur });
        await entrerDansLaDemo(page);
        await page.setViewportSize({ width: largeur, height: hauteur });   // l'entrée dans la démo pose sa propre taille
        if (sombre) await page.evaluate(() => document.body.classList.remove('mode-clair'));
        const reelles = () => page.evaluate(async () => (await db.keys()).filter((c) => !c.startsWith('demo') && JSON.stringify(db.getSync(c, null) || '').includes('TROIS_PRAT')));
        await page.evaluate(() => window.Assistance.parcours().find((p) => p.id === 'pratique').lancerModele());
        const S = `${largeur}`;

        await titre(page, 'La même classe, trois fois');
        await expect(bulle(page)).toContainText('Parcours 10 · Choisir ta pratique de notation · Je regarde');
        await expect(page.locator('#tableEtudiantsListe tbody tr', { hasText: '9810004' })).toContainText('50,4');
        await bulleEntiere(page); await capturer(page, `${S}-1`);
        await suivant(page);

        await titre(page, 'définitif');
        const carte = page.locator('#contenuProfilEtudiant .note-finale-section');
        await expect(carte).toContainText('42,4'); await expect(carte).toContainText('50,4');
        await bulleEntiere(page); await capturer(page, `${S}-2`);
        await bulle(page).getByRole('button', { name: 'Voir sa note en hybride' }).click();

        await titre(page, "L'hybride");
        await expect(carte).toContainText('8 meilleures sur 8'); await expect(carte).toContainText('51,9');
        await bulleEntiere(page); await capturer(page, `${S}-3`);
        await bulle(page).getByRole('button', { name: 'Voir sa note par standards' }).click();

        await titre(page, "L'alternative : par standards");
        const note = page.locator('#contenuProfilEtudiant .pc-note');
        await expect(note).toContainText('61,3');
        await expect(note.locator('tr', { hasText: 'Appuyer par des preuves' })).toContainText('Incomplet ou insuffisant');
        await bulleEntiere(page); await capturer(page, `${S}-4`);
        await suivant(page);

        await titre(page, 'Ce que la note ne dit pas');
        await expect(page.locator('#tableEtudiantsListe tbody tr', { hasText: '9830003' })).toContainText('80');
        await expect(page.locator('#tableEtudiantsListe tbody tr', { hasText: '9830002' })).toContainText('72,5');
        await bulleEntiere(page); await capturer(page, `${S}-5`);
        await suivant(page);

        await titre(page, "D'où viennent ces approches"); await bulleEntiere(page); await capturer(page, `${S}-6`);
        await suivant(page);
        await titre(page, 'À quelle question ta note répond-elle');
        await expect(bulle(page)).toContainText('Objectif atteint');
        await bulleEntiere(page); await capturer(page, `${S}-7`);
        expect(await reelles()).toEqual([]);
        await bulle(page).getByRole('button', { name: 'Terminer' }).click();
        await expect(bulle(page)).toBeHidden();
        expect(await page.evaluate(() => window.Assistance.etatModeleDe('pratique').etat)).toBe('fait');
        expect(erreurs).toEqual([]);
    });
}

/** « Nous faisons » : l'assistant, par « Je sais ce que je veux », famille hybride, jusqu'à la pratique créée. */
async function creerUneHybride(page) {
    const m = page.locator('#modalWizardPratiqueV2'), creer = page.locator('#wizard-v2-btn-creer');
    await page.locator('#conception-pratiques-notation [data-action="creerNouvellePratique"]').click();
    await titre(page, 'Tu hésites encore'); await capturer(page, 'nous-1b');
    await m.locator('.wizard-v2-radio-card:has(input[name="porteEntree"][value="famille"])').click();
    await page.click('#wizard-v2-btn-suivant');
    await titre(page, 'Tes réponses'); await capturer(page, 'nous-2');
    await m.getByRole('button', { name: "Choisir l’hybride" }).click();
    for (let k = 0; k < 14 && !(await creer.isVisible()); k++) {
        // Une réponse par question : la reprise offerte, « aucune » règle spéciale, sinon le premier choix ; un nom fictif dans les champs vides.
        await m.evaluate((el) => {
            const vus = {};
            [...el.querySelectorAll('input[type="radio"][name], input[type="checkbox"][name]')].forEach((r) => { (vus[r.name] = vus[r.name] || []).push(r); });
            Object.values(vus).forEach((l) => { if (!l.some((r) => r.checked)) (l.find((r) => r.value === 'aucune' || r.value === 'oui') || l[0]).click(); });
            [...el.querySelectorAll('input[type="text"], input:not([type])')].filter((c) => c.offsetParent && !c.value).forEach((c, i) => { c.value = 'Banc ' + (i + 1); c.dispatchEvent(new Event('input', { bubbles: true })); c.dispatchEvent(new Event('change', { bubbles: true })); });
            [...el.querySelectorAll('select')].filter((s) => s.offsetParent && !s.value).forEach((s) => { s.value = [...s.options].find((o) => o.value).value; s.dispatchEvent(new Event('change', { bubbles: true })); });
        });
        await page.click('#wizard-v2-btn-suivant', { timeout: 5000 });
    }
    await creer.click();
    await repondreALaQuestionDeLEchelle(page);
}

test('« Nous faisons » : refusé sans classe ; la pratique créée, laissée, reprise, puis appliquée', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrirEspaceVide(page, 1180, { hauteur: 820 });
    expect(await page.evaluate(() => window.ParcoursPratique.refus())).toContain('il faut une classe');
    await mettreLaClasseEnPlace(page);
    expect(await page.evaluate(() => window.ParcoursPratique.refus())).toBeNull();
    const lancer = () => page.evaluate(() => { window.Assistance.lancerParcours('pratique'); });
    await lancer();
    await titre(page, 'La question de ta note'); await bulleEntiere(page); await capturer(page, 'nous-1');
    await creerUneHybride(page);

    await titre(page, "L'appliquer à ton cours"); await bulleEntiere(page); await capturer(page, 'nous-3');
    const appliquee = () => page.evaluate(() => window.designerPratiqueActive().idBrut || null);
    const avant = await appliquee();
    await bulle(page).getByRole('button', { name: "Continuer sans l'appliquer" }).click();
    await titre(page, 'Ce que tu diras à ta classe');
    await expect(bulle(page)).toContainText('« Hybride »');
    await expect(bulle(page)).not.toContainText("C'est fait : ta pratique s'applique");
    expect(await appliquee()).toBe(avant);
    await bulle(page).getByRole('button', { name: 'Plus tard' }).click();
    await lancer();
    await titre(page, 'Ce que tu diras à ta classe'); await bulleEntiere(page); await capturer(page, 'nous-4');

    // L'application au cours, par le geste de la page : l'étape 3 est faite, le parcours finit.
    await page.evaluate(() => window.ParcoursMoteur.allerA(2));
    await titre(page, "L'appliquer à ton cours");
    const id = await page.evaluate(() => window.ParcoursEvaluer.gestesDePratique.maPratique().id);
    await page.selectOption('#menuPratiques', id);
    await page.locator('#conteneurEditionPratique [data-action="appliquerPratiqueAuCoursActive"]').click();
    await titre(page, 'Ce que tu diras à ta classe');
    await expect(bulle(page)).toContainText("C'est fait : ta pratique s'applique à ton cours.");
    expect(await appliquee()).toBe(id);
    await bulle(page).getByRole('button', { name: 'Continuer' }).click();
    await titre(page, 'Ta pratique est choisie'); await expect(bulle(page)).toContainText('Objectif atteint'); await capturer(page, 'nous-5');
    await bulle(page).getByRole('button', { name: 'Terminer' }).click();
    expect(await page.evaluate(() => window.Assistance.etatDe('pratique').etat)).toBe('fait');
});

test('le panneau « Parcours assistés » s’arrête au-dessus du bandeau de la démo : sa dernière ligne se lit', async ({ page }) => {
    await entrerDansLaDemo(page);
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.evaluate(() => document.getElementById('btn-assistance-menu').click());
    const panneau = page.locator('.assistance-panneau');
    await expect(panneau).toBeVisible();
    await panneau.evaluate((p) => { p.scrollTop = p.scrollHeight; });
    const haut = await page.locator('#bandeau-demo').evaluate((b) => b.getBoundingClientRect().top);
    expect(await panneau.evaluate((p) => p.getBoundingClientRect().bottom)).toBeLessThanOrEqual(haut + 0.5);
    expect(await panneau.evaluate((p) => p.lastElementChild.getBoundingClientRect().bottom)).toBeLessThanOrEqual(haut);
    if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/panneau-demo.png` });
});
