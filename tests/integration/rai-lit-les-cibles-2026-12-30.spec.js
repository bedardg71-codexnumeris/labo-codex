import { test, expect } from '@playwright/test';
import path from 'node:path';
import { entrerDansLaDemo } from './harness/parcours-de-comparaison.js';

// LA RàI LIT LES CIBLES EN « PAR STANDARDS » (30 déc. 2026, #1421 ; dépistage, lot 3).
// Rapport : plans de travail/RAPPORT-2026-12-30-rai-lit-les-cibles.md. Tout se joue dans la démo (données fictives) : on donne
// ses deux seuils à l'échelle et deux niveaux de plus à une cible. Les règles sont en Vitest (tests/unit/rai-lit-les-cibles-2026-12-30.test.js).
// CAPTURES_LOT_3=<dossier> : les captures, à 1180 et 820 px, clair et sombre.

const CAPTURES = process.env.CAPTURES_LOT_3 || '';
const FAIBLE = '9700006', SOLIDE = '9700002', PROVISOIRE = '9700001', EN_UN_POINT = '9700007';

async function choisir(page, gc) {
    await page.selectOption('#selectGroupeCoursHeader', gc);
    await expect.poll(() => page.evaluate(() => (db.getSync('groupeCoursActif', null) || {}).id)).toBe(gc);
}

async function ouvrir(page, da) {
    await page.evaluate((d) => {
        window.afficherSection('suivi');
        window.afficherSousSection('suivi-profil');
        window.afficherProfilComplet(d);
    }, da);
    await expect(page.locator('#contenuProfilEtudiant .profil-contenu-body').first()).toBeVisible({ timeout: 30000 });
}

async function sansDebordement(page, nom, cible) {
    if (CAPTURES) await page.addStyleTag({ content: '*, *::before { transition: none !important; }' });
    for (const largeur of [1180, 820]) {
        await page.setViewportSize({ width: largeur, height: CAPTURES ? 1300 : 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
        if (CAPTURES) for (const clair of [true, false]) {
            await page.evaluate((c) => {
                document.body.classList.toggle('mode-clair', c);
            }, clair);
            await page.locator(cible).first().evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 260));
            await page.screenshot({ path: path.join(CAPTURES, nom + '-' + largeur + '-' + (clair ? 'clair' : 'sombre') + '.png') });
        }
    }
    await page.setViewportSize({ width: 1180, height: 900 });
}


/** Deux seuils à l'échelle, « La rédaction » essentielle, et deux niveaux sous le seuil de plus à cette cible pour deux personnes. */
const poserLeCas = (page, das) => page.evaluate((liste) => {
    const copie = (nom) => JSON.parse(JSON.stringify(db.getSync(cle(nom), [])));
    const poser = (nom, v) => db.setSync(cle(nom), v); // security-ok: fixture de test
    const conf = window.designerPratiqueActive().donnees.configuration;
    poser('echellesTemplates', copie('echellesTemplates').map((e) => (e.id === conf.echelleId ? Object.assign(e, { seuilSuffisance: '3', seuilMaitrise: '4' }) : e)));
    const ensembles = copie('ensemblesCibles');
    const redaction = ensembles.find((e) => e.id === conf.ensembleCiblesId).cibles.find((c) => /rédaction/i.test(c.etiquette));
    redaction.essentielle = true;
    poser('ensemblesCibles', ensembles);
    const toutes = copie('inscriptionsCibles');
    const ajouts = liste.flatMap((da) => {
        const une = toutes.find((i) => i.type === 'inscription' && i.da === da && i.cibleId === redaction.id);
        return [['2025-11-28', 'conversation', '2'], ['2025-12-03', 'observation', '1']].map(([date, origine, niveau], i) =>
            Object.assign({}, une, { id: 'FICTIVE-' + da + '-' + i, date, horodatage: date + 'T15:00:00.000Z', productionId: null, origine, niveau }));
    });
    poser('inscriptionsCibles', toutes.concat(ajouts));
}, das);

const ouvrirLaListe = async (page) => {
    await page.evaluate(() => { window.afficherSection('suivi'); window.afficherSousSection('suivi-liste'); window.afficherListeEtudiantsConsultation(); });
    await expect(page.locator('#tbody-suivi-liste tr').first()).toBeVisible();
};
/** Une rangée de la liste : le texte des colonnes Profils et RàI. */
const dansLaListe = async (page, da) => {
    const cellules = page.locator('#tbody-suivi-liste tr', { has: page.locator('td:nth-child(2)', { hasText: da }) }).locator('td');
    return { profil: (await cellules.nth(9).textContent()).trim(), rai: (await cellules.nth(10).textContent()).trim() };
};

test.describe('La RàI lit les cibles', () => {
    test.describe.configure({ timeout: 150000 });

    test('le profil : niveau 3 sur une cible essentielle, niveau 2 sans la note basse, note provisoire dite ; la liste dit la même chose', async ({ page }) => {
        await entrerDansLaDemo(page);
        await choisir(page, 'GC_DEMO_STD');
        await poserLeCas(page, [FAIBLE, EN_UN_POINT]);
        const contenu = page.locator('#contenuProfilEtudiant');
        const attendu = {
            [FAIBLE]: { niveau: 'Niveau 3', profil: 'Difficulté persistante', texte: /sous le seuil minimal de réussite, avec une difficulté persistante sur une cible essentielle : La rédaction\./ },
            [EN_UN_POINT]: { niveau: 'Niveau 2', profil: 'Difficulté persistante', texte: /au seuil minimal de réussite ou au-dessus\. La rédaction : les trois derniers niveaux sous ce seuil\./ },
            [SOLIDE]: { niveau: 'Niveau 1', profil: 'Stable', texte: /au seuil minimal de réussite ou au-dessus\./ },
            [PROVISOIRE]: { niveau: 'Niveau 1', profil: 'Difficulté émergente', texte: /Provisoire : [\d,]+\s% sur 4 cibles de 5/ }
        };
        for (const [da, a] of Object.entries(attendu)) {
            await ouvrir(page, da);
            await page.evaluate(() => window.changerSectionProfil('accompagnement'));
            await expect(contenu, da).toContainText(a.niveau);
            await expect(contenu, da).toContainText(a.texte);
            await expect(contenu, da).not.toContainText(/RàI ne les lit pas encore|bloqué/);
            await sansDebordement(page, 'rai-' + a.niveau.replace(' ', '-').toLowerCase() + (da === PROVISOIRE ? '-provisoire' : ''), '#contenuProfilEtudiant .profil-contenu-body');
        }
        await ouvrirLaListe(page);
        for (const [da, a] of Object.entries(attendu)) expect(await dansLaListe(page, da), da).toEqual({ profil: a.profil, rai: a.niveau.replace('Niveau ', '') });
        await sansDebordement(page, 'liste', '#tableEtudiantsListe');
        // Le filtre par niveau lit la même fonction.
        await page.selectOption('#filtre-rai-liste', '3');
        await expect(page.locator('#tbody-suivi-liste tr')).toHaveCount(1);
        await expect(page.locator('#tbody-suivi-liste tr')).toContainText(FAIBLE);
    });

    test('l\'assistant : la case « Cible essentielle », son aide une seule fois, et la cible enregistrée avec sa marque', async ({ page }) => {
        await entrerDansLaDemo(page);
        await choisir(page, 'GC_DEMO_STD');
        await page.evaluate(() => window.ouvrirWizardV2());
        const carte = (t) => page.locator('.wizard-v2-radio-card', { hasText: t });
        const suivant = page.locator('#wizard-v2-btn-suivant');
        await carte('Partir d\'un modèle').click(); await suivant.click();
        await carte('Modèle par standards').click(); await suivant.click();
        await expect(page.locator('#wizard-v2-titre')).toHaveText('Les cibles du cours');
        const lignes = page.locator('.editeur-cibles-ligne--std');
        for (const [i, nom] of ['Lire un texte', 'Rédiger un texte'].entries()) {
            if (await lignes.count() <= i) await page.locator('.editeur-cibles-ajouter').first().click();
            await lignes.nth(i).locator('.editeur-cibles-etiquette').fill(nom);
        }
        await expect(page.locator('.editeur-cibles-aide-essentielle')).toHaveCount(1);
        await expect(page.locator('.editeur-cibles-aide-essentielle')).toContainText('Sans cible cochée, toutes comptent.');
        await lignes.nth(1).getByLabel('Cible essentielle').check();
        await sansDebordement(page, 'case-cible-essentielle', '.editeur-cibles-aide-essentielle');
        await suivant.click();
        await expect(page.locator('#wizard-v2-titre')).toHaveText('Récapitulatif');
        await page.locator('#wizard-v2-recap-nom').fill('Fictive essentielle');
        await page.locator('#wizard-v2-btn-creer').click();
        await expect.poll(() => page.evaluate(() => {
            const p = (db.getSync(cle('pratiquesConfigurables'), []) || []).find((x) => x.nom === 'Fictive essentielle');
            const e = p && (db.getSync(cle('ensemblesCibles'), []) || []).find((x) => x.id === p.configuration.ensembleCiblesId);
            return e ? e.cibles.map((c) => [c.etiquette, 'essentielle' in c ? c.essentielle : 'absente']) : null;
        })).toEqual([['Lire un texte', 'absente'], ['Rédiger un texte', true]]);
    });
});
