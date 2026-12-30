/**
 * TROIS GROUPES, UNE MÊME CLASSE (30 déc. 2026, dépistage lot 6, #1425), joué dans la démo : données fictives.
 * Consigne : plans de travail/CONSIGNE-2026-12-30-lot-6-trois-groupes-de-demo.md.
 * Les notes et les constats sont ceux que l'application calcule ; le tableau ci-dessous est ce qu'elle dit, pas ce qu'on voulait.
 */
import { test, expect } from '@playwright/test';
import { entrerDansLaDemo } from './harness/parcours-de-comparaison.js';
import { attendreApplication } from './harness/attendre-application.js';

test.describe.configure({ timeout: 90000 });   // WebKit Linux : 28 s pour l'un d'eux sur une machine chargée

const BOUTON = '#bandeau-demo-trois-groupes';
const AJOUTER = 'Ajouter les trois groupes à comparer', RETIRER = 'Retirer les trois groupes';

async function basculer(page, attendu) {
    await page.click(BOUTON);
    await expect(page.locator(BOUTON)).toHaveText(attendu);
}

async function ouvrirLeGroupe(page, id) {
    if ((await page.evaluate(() => db.getSync('groupeCoursActif', null).id)) !== id) await page.selectOption('#selectGroupeCoursHeader', id);
    await page.waitForFunction((gc) => db.getSync('groupeCoursActif', null).id === gc && Object.keys(obtenirSeancesCompletes() || {}).length > 0
        && obtenirEtudiantsCoursActif().length > 0 && (gc === 'GC_DEMO_STD' || calculerTousLesIndices(obtenirEtudiantsCoursActif()[0].da).A > 0), id);   // ce groupe-là n'a aucune présence saisie
}

/** Une ligne par élève : note, niveau RàI, constats. */
const lireLeGroupe = (page) => page.evaluate(() => Object.fromEntries(obtenirEtudiantsCoursActif().map((e) => {
    const lus = Constats.lire(e.da);
    return [e.prenom, [noteDuCoursAffichee(e.da, calculerTousLesIndices(e.da)), determinerNiveauRaiPedagogique(e.da).niveau, [...lus.defis, ...lus.forces].map((c) => c.code).join(' ')].join(' | ')];
})));

const TABLEAU = {
    TROIS_GC_CUM: { Pinson: '75.4 | 1 | D1', 'Héron': '68.3 | 1 | F1', Blaireau: '77.3 | 1 | D3 F1', Lynx: '50.4 | 2 | D2 F1 F5', Dauphin: '88.5 | 1 | F1 F5 F4', Cerf: '70.4 | 1 | D1 D5 F4' },
    TROIS_GC_HYB: { Pinson: '73.3 | 1 | D1', 'Héron': '68.3 | 1 | F1', Blaireau: '76.3 | 1 | D3 F1 F2', Lynx: '51.9 | 3 | D2 F1 F3', Dauphin: '94.1 | 1 | F1 F2 F4', Cerf: '65 | 1 | D1 D5 F4' },
    TROIS_GC_STD: { Pinson: '80 | 1 | D1 D3 F2', 'Héron': '72.5 | 2 | D2 D3 F1 F2', Blaireau: '80 | 1 | D3 F1 F2', Lynx: '61.3 | 2 | D2 F1 F3', Dauphin: '95 | 1 | F1 F2 F4', Cerf: '65 | 1 | D1 D5 F4' }
};

test('ajouter : le menu les nomme, chaque groupe calcule ; les groupes de la démo ne bougent pas ; retirer', async ({ page }) => {
    test.setTimeout(90000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text().slice(0, 200)); });
    await entrerDansLaDemo(page);
    const actuels = async () => { const lus = {}; for (const gc of ['GC_DEMO_STD', 'GC_DEMO']) { await ouvrirLeGroupe(page, gc); lus[gc] = await lireLeGroupe(page); } return lus; };
    const avant = await actuels();
    await expect(page.locator(BOUTON)).toHaveText(AJOUTER);
    await basculer(page, RETIRER);
    await expect(page.locator('body')).toContainText('Trois groupes, les mêmes élèves, trois façons de noter.');
    expect(await page.locator('#selectGroupeCoursHeader option[value^="TROIS_"]').evaluateAll((l) => l.map((o) => o.dataset.principal)))
        .toEqual(['Lecture et écriture · Cumulative', 'Lecture et écriture · Hybride', 'Lecture et écriture · Par standards']);
    for (const [gc, attendu] of Object.entries(TABLEAU)) {
        await ouvrirLeGroupe(page, gc);
        await expect.poll(() => lireLeGroupe(page), { message: gc }).toEqual(attendu);
        // Une présence saisie à chaque séance du calendrier, ni plus ni moins.
        expect(await page.evaluate(() => Object.keys(obtenirSeancesCompletes()).sort())).toEqual(await page.evaluate(() => [...window.PACK_TROIS_GROUPES.SEANCES]));
    }
    expect(await actuels()).toEqual(avant);
    // Les parcours assistés n'y voient pas un groupe créé par la personne.
    expect(await page.evaluate(() => window.ParcoursClasse.deuxiemeGroupe())).toBeNull();
    await ouvrirLeGroupe(page, 'TROIS_GC_STD');
    await basculer(page, AJOUTER);
    expect(await page.evaluate(() => db.getSync('groupeCoursActif', null).id)).toBe('GC_DEMO');
    await expect(page.locator('#selectGroupeCoursHeader option[value^="TROIS_"]')).toHaveCount(0);
    expect(await actuels()).toEqual(avant);
    expect(erreurs).toEqual([]);
});

test('la note enregistrée de l’hybride est celle que l’application recalcule ; sa grille est suivie au dépistage', async ({ page }) => {
    await entrerDansLaDemo(page);
    expect(await page.evaluate(() => diagnostiquerGrilleReferenceDepistage().grille.nom)).toBe('Grille-5 FR-HOLIS-20 H26');
    await basculer(page, RETIRER);
    await ouvrirLeGroupe(page, 'TROIS_GC_HYB');
    const lu = await page.evaluate(() => {
        const { GRILLE, ECHELLE } = window.PACK_TROIS_GROUPES;
        const copies = db.getSync('demo_evaluationsSauvegardees', []).filter((e) => e.grilleId === GRILLE.id);
        return { copies: copies.length, ecarts: copies.filter((e) => formaterNotePourcentage(noteDuCalculActuel(e, GRILLE, ECHELLE).pourcentage) !== formaterNotePourcentage(e.noteFinale)).length,
            grille: diagnostiquerGrilleReferenceDepistage().grille.nom };
    });
    expect(lu).toEqual({ copies: 39, ecarts: 0, grille: 'Quatre apprentissages' });
});

test('« En hausse » : dans la liste, au filtre et au profil', async ({ page }) => {
    await entrerDansLaDemo(page);
    await basculer(page, RETIRER);
    await ouvrirLeGroupe(page, 'TROIS_GC_CUM');
    await page.evaluate(() => { window.afficherSection('suivi'); window.afficherSousSection('suivi-liste'); });
    await page.locator('input[name="constats-cote"][value="forces"]').check();
    const filtre = page.locator('.constats-bouton[data-param="F5"]');
    await expect(filtre).toHaveText(/En hausse\s*2/);
    await filtre.click();
    await expect(page.locator('#tableEtudiantsListe tbody tr')).toHaveCount(2);
    await expect(page.locator('#tableEtudiantsListe [aria-label="En hausse : 60"]')).toBeVisible();
    await page.evaluate(() => window.afficherProfilComplet('9810004'));
    await expect(page.locator('.constats-carte')).toContainText('En hausse depuis 3 productions : 53,6, 56,8 et 60.');
});

test('« En hausse » par cible, en « Par standards » : il l’emporte sur « Dernier résultat plus haut »', async ({ page }) => {
    await entrerDansLaDemo(page);
    await basculer(page, RETIRER);
    await ouvrirLeGroupe(page, 'TROIS_GC_STD');
    // Lynx, « Dégager une idée » : I, I, D dans l'ensemble. Un niveau M de plus : I, D, M.
    const cle = await page.evaluate(() => {
        for (const nom of db.keysSync()) {
            const liste = db.getSync(nom, null);
            const derniere = Array.isArray(liste) && liste.find((x) => x && x.id === 'TROIS_INSC_9830004_8_idee');
            if (derniere) { db.setSync(nom, liste.concat(Object.assign({}, derniere, { id: 'TROIS_INSC_essai', niveau: 'M', date: '2025-12-09', horodatage: '2025-12-09T17:00:00.000Z' }))); return nom; }
        }
        return null;
    });
    expect(cle).not.toBeNull();
    await page.evaluate(() => { window.afficherSection('suivi'); window.afficherSousSection('suivi-liste'); });
    await page.locator('input[name="constats-cote"][value="forces"]').check();
    await expect(page.locator('#tableEtudiantsListe [aria-label="En hausse : M"]')).toBeVisible();
    await page.evaluate(() => { window.afficherSousSection('suivi-profil'); window.afficherProfilComplet('9830004'); });
    const carte = page.locator('.constats-carte');
    await expect(carte).toContainText('Dégager une idée : en hausse depuis 3 niveaux.');
    await expect(carte).not.toContainText('Dégager une idée : dernier niveau');
    if (process.env.CAPTURE_HAUSSE) await carte.screenshot({ path: process.env.CAPTURE_HAUSSE });
});

test('l’ensemble reste après un rechargement, une sortie et une rentrée ; « Remettre la démo à neuf » le retire', async ({ page }) => {
    test.setTimeout(90000);
    await entrerDansLaDemo(page);
    await basculer(page, RETIRER);
    await expect.poll(() => page.evaluate(() => db.get('demo_groupesCours', []).then((l) => l.length))).toBe(6);
    await page.reload();
    await attendreApplication(page);
    await expect(page.locator(BOUTON)).toHaveText(RETIRER);
    await expect(page.locator('#selectGroupeCoursHeader option[value^="TROIS_"]')).toHaveCount(3);
    await page.evaluate(() => window.desactiverModeDemo());
    expect(await page.evaluate(() => (db.getSync('cours', []) || []).filter((c) => c.id.startsWith('TROIS_')).length)).toBe(0);
    await expect(page.locator(BOUTON)).toBeHidden();
    await page.evaluate(() => window.activerModeDemo());
    await expect(page.locator('#selectGroupeCoursHeader option[value^="TROIS_"]')).toHaveCount(3);
    await page.evaluate(() => window.remettreDemoANeuf());
    await expect(page.locator(BOUTON)).toHaveText(AJOUTER);
    expect(await page.evaluate(async () => (await db.keys()).filter((c) => JSON.stringify(db.getSync(c, null) || '').includes('TROIS_')))).toEqual([]);
});

test('le bandeau garde ses 30 px, avec ou sans productions importées', async ({ page }) => {
    await entrerDansLaDemo(page);
    for (const largeur of [1180, 820, 744]) {
        for (const importees of [false, true]) {
            await page.setViewportSize({ width: largeur, height: 820 });
            await page.evaluate((montre) => { const b = document.getElementById('bandeau-demo-retirer-copies'); b.textContent = 'Retirer les productions importées (12)'; toggleDisplay(b, montre); }, importees);
            expect(await page.locator('#bandeau-demo').evaluate((b) => b.offsetHeight), `${largeur} px, ${importees}`).toBe(30);
        }
    }
});
