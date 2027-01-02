import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// REPRENDRE DES CONSIGNES, DANS CONCEPTION › PRODUCTIONS — 31 DÉCEMBRE 2026 (js/consignes-fiche.js)
// =======================================================================
// Le chemin direct : dupliquer, renommer, copier, coller, sans l'accueil ni une démarche. Noms fictifs. Captures : CAPTURES_DEMARCHES=<dossier>.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = process.env.CAPTURES_DEMARCHES || '';
const capture = async (page, nom) => { if (DOSSIER) await page.locator('#consignesFiche').screenshot({ path: path.join(DOSSIER, nom + '.png') }); };
const SOURCE = {
    id: 'PROD_A', titre: 'Analyse 1', type: 'travail', ponderation: 15, dansBibliotheque: true,
    objectif: 'Établir <b>le propos</b>.', tache: 'Consignes : rédige 500 mots.\nRelis-toi.', detailTache: 'Choisis une nouvelle.',
    dateEcheance: '2026-11-02', echeancesParGroupe: { GC_un: { assignee: true, date: '2026-11-02' } },
    champsPersonnalises: [{ id: 'CP_1', titre: 'Matériel', contenu: 'Ton livre' }], ordreBlocs: ['CP_1', 'tache', 'objectif', 'detailTache'], titresBlocs: { tache: 'Ta mission' }
};

async function ouvrir(page, largeur = 1180) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => {
        window.__copie = null;
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__copie = t; } } });
    });
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    await page.evaluate(async (p) => {
        await modifierEtAnnoncer(cle('groupesCours'), () => [{ id: 'GC_un', groupeNum: '1', nom: 'Fictif' }], []);
        await modifierEtAnnoncer(cle('productions'), () => [p], []);
        window.__dues = () => db.getSync(cle('productions'), []).filter((x) => { const e = obtenirEcheanceEffective(x, 'GC_un'); return e.assignee && e.date; }).map((x) => x.id);
        window.afficherSection('conception');
        window.afficherSousSection('conception-productions');
        await window.chargerProductionPourModif(p.id);
    }, SOURCE);
    await expect(page.locator('#productionTache')).toHaveValue(SOURCE.tache);
    return erreurs;
}
const fiche = (page) => page.locator('#consignesFiche');
const geste = (page, nom) => fiche(page).getByRole('button', { name: nom, exact: true });
const productions = (page) => page.evaluate(() => db.getSync(cle('productions'), []));
const coller = async (page, texte) => { await geste(page, 'Remplir ma fiche avec un texte').click(); await page.locator('#consignesFicheTexte').fill(texte); await geste(page, 'Répartir le texte').click(); };

test('dupliquer, renommer, copier, coller : la source ne bouge pas, la copie n’est pas due', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await page.locator('#btnDupliquerProduction').click();
    await expect.poll(async () => (await productions(page)).length).toBe(2);
    const id = (await productions(page))[1].id;
    await expect(page.locator('#productionTitre')).not.toHaveValue('Analyse 1');
    expect((await productions(page))[1]).toMatchObject({ dateEcheance: null, echeancesParGroupe: { GC_un: { assignee: false, date: null } } });
    expect(await page.evaluate((i) => { const p = db.getSync(cle('productions'), []).find((x) => x.id === i); return obtenirEcheanceEffective(p, 'GC_un'); }, id)).toMatchObject({ assignee: false });
    // Ce que la complétion compte : la copie n'y est pas ; la source, si.
    expect(await page.evaluate(() => window.__dues())).toEqual(['PROD_A']);
    await page.locator('#productionTitre').fill('Analyse d’hiver');
    await page.locator('#productionTitre').press('Tab');

    await geste(page, 'Copier ma fiche en texte').click();
    await expect(fiche(page).getByRole('status')).toHaveText('Consignes copiées. Tes champs ajoutés n’y sont pas : Matériel.');
    const copie = await page.evaluate(() => window.__copie);
    expect(copie).not.toMatch(/2026-11|15|Ton livre/);
    await coller(page, copie);
    await expect(fiche(page).getByRole('status')).toHaveText('Ce texte dit la même chose que ta fiche.');

    await coller(page, copie.replace('500', '700').replace(/Détails[\s\S]*/, ''));
    await expect(fiche(page)).toContainText('Ta mission');
    await expect(fiche(page).locator('.cf-compare')).toHaveCount(1);
    await capture(page, 'cf-comparer');
    await expect(page.locator('#productionTache')).toHaveValue(SOURCE.tache);
    await geste(page, 'Garder ma fiche').click();
    await expect(page.locator('#productionTache')).toHaveValue(SOURCE.tache);

    await coller(page, copie.replace('500', '700').replace(/Détails[\s\S]*/, ''));
    await geste(page, 'Remplacer').click();
    await expect.poll(async () => (await productions(page)).find((p) => p.id === id).tache).toBe(SOURCE.tache.replace('500', '700'));
    const [source, suite] = await productions(page);
    expect(source).toMatchObject(SOURCE);
    expect(suite).toMatchObject({ titre: 'Analyse d’hiver', objectif: SOURCE.objectif, detailTache: SOURCE.detailTache, champsPersonnalises: SOURCE.champsPersonnalises, titresBlocs: SOURCE.titresBlocs, ordreBlocs: SOURCE.ordreBlocs });
    expect(suite.echeancesParGroupe).toEqual({ GC_un: { assignee: false, date: null } });
    expect(erreurs).toEqual([]);
});

test('une production neuve : le texte se pose sans rien enregistrer ; à 390 px, rien ne déborde', async ({ page }) => {
    const erreurs = await ouvrir(page, 390);
    await page.evaluate(() => window.chargerProductionPourModif && window.creerNouvelleProduction());
    await expect(page.locator('#productionObjectif')).toHaveValue('');
    await geste(page, 'Copier ma fiche en texte').click();
    await expect(fiche(page).getByRole('alert')).toContainText('Rien à copier');
    await geste(page, 'Remplir ma fiche avec un texte').click();
    await geste(page, 'Répartir le texte').click();
    await expect(fiche(page).getByRole('alert')).toHaveText('Colle d’abord ton texte.');
    await capture(page, 'cf-coller-390');
    await page.locator('#consignesFicheTexte').fill('Objectif\nLire.\n\nTâche\nÉcrire.');
    await geste(page, 'Répartir le texte').click();
    await expect(page.locator('#productionTache')).toHaveValue('Écrire.');
    await expect(fiche(page).getByRole('status')).toContainText('« Créer la production »');
    expect(await productions(page)).toHaveLength(1);
    expect(await fiche(page).evaluate((n) => n.scrollWidth <= n.clientWidth && [...n.querySelectorAll('button')].filter((b) => b.checkVisibility()).every((b) => b.getBoundingClientRect().height >= 44))).toBe(true);
    expect(erreurs).toEqual([]);
});

test('le skill, s’il y en a un, se prend dans l’accueil de Productions et dans la fiche', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await page.evaluate(async () => {   // les skills d'essai seulement : la section est vide, puis en reçoit deux
        const s = (n) => ({ id: 'SKILL_' + n, nom: 'essai-' + n, description: 'Essai', section: 'consignes', texte: '---\nname: essai-' + n + '\ndescription: Essai\n---\nBonjour ' + n, origine: 'recu' });
        window.SkillsFournis = window.SkillsFournis.filter((f) => f.section !== 'consignes');
        await window.chargerProductionPourModif('PROD_A');
        window.__cache = !document.getElementById('consignesFicheIA').checkVisibility();
        await modifierEtAnnoncer('bibliothequeSkillsIA', () => [s('un'), s('deux')], []);
        window.BibliothequeIA.rendreZones();
        await window.chargerProductionPourModif('PROD_A');
    });
    expect(await page.evaluate(() => window.__cache)).toBe(true);
    await geste(page, 'Obtenir le guide pour mon IA').click();
    await fiche(page).locator('select').selectOption('SKILL_deux');
    await geste(page, 'Pour une autre IA (copier le texte)').click();
    await expect.poll(() => page.evaluate(() => window.__copie)).toContain('Bonjour deux');
    await capture(page, 'cf-ia');
    await geste(page, 'Fermer').click();
    await expect(fiche(page).locator('.cf-zone')).toHaveCount(0);
    await page.evaluate(() => window.fermerFicheProduction());
    await expect(page.locator('#accueilSkillConsignes')).toBeVisible();
    expect(erreurs).toEqual([]);
});

test('« Dupliquer » de la bibliothèque et « Dupliquer et modifier » d’un exemple : sans échéance non plus', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await page.evaluate(async () => {
        await window.dupliquerEtEditerProduction('PROD_A');
        await window.dupliquerProductionBibliotheque('PROD_A');
    });
    const copies = await page.evaluate(() => db.getSync(cle('productions'), []).filter((p) => p.id !== 'PROD_A'));
    expect(copies).toHaveLength(2);
    for (const c of copies) expect(c).toMatchObject({ dateEcheance: null, echeancesParGroupe: { GC_un: { assignee: false, date: null } } });
    expect(erreurs).toEqual([]);
});
