import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { repondreAuxQuestions } from './harness/questions-de-la-pratique.js';

// =======================================================================
// « PRÉPARER UNE PRODUCTION », À L'ACCUEIL — 30 DÉCEMBRE 2026 (js/demarche-production.js)
// =======================================================================
// Du nom aux consignes transmises, par les trois départs ; l'étape 1 suit la pratique ; ce qui est écrit, et rien avant.
// Noms fictifs. Captures : CAPTURES_DEMARCHES=<dossier>.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = process.env.CAPTURES_DEMARCHES || '';
const capture = async (page, nom) => { if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, nom + '.png'), fullPage: true }); };

async function ouvrir(page, { largeur = 1180, clair = false, groupes = 1, cibles = false } = {}) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c); window.AccueilDemarches.basculer('preparer-une-production'); window.VueSimple.aller('classe'); }, clair);
    await page.locator('#vs-liste').fill('9990001, Albatros, Ada\n9990002, Baobab, Boréal');
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    if (cibles) {
        await page.evaluate(() => window.VueSimple.aller('pratique'));
        await page.locator('[data-action="VueSimple.choisirFamille"][data-param="alternative"]').click();
        await page.locator('[data-action="VueSimple.choisirModele"][data-param="par-standards"]').click();
        await page.locator('#vs-cibles-lignes').fill('Dégager\nAppuyer');
        await repondreAuxQuestions(page);
        await page.locator('[data-action="VueSimple.creerParStandards"]').click();
        await expect(page.locator('#vs-bloc-cibles')).toBeVisible();
        await page.evaluate(async () => {
            const [e] = db.getSync(cle('ensemblesCibles'), []);
            await modifierEtAnnoncer(cle('ensemblesCibles'), (l) => { l.find((x) => x.id === e.id).cibles = [{ id: 'C1', etiquette: 'Dégager le <b>propos</b>' }, { id: 'C2', etiquette: 'Appuyer une idée' }]; return l; }, []);
        });
    }
    await page.evaluate(async (n) => {
        if (n > 1) await modifierEtAnnoncer(cle('groupesCours'), (l) => l.concat([Object.assign({}, l[0], { id: 'GC_deux', groupeNum: '8' })]), []);
        window.afficherSection('accueil');
    }, groupes);
    return erreurs;
}
const bloc = (page) => page.locator('[data-demarche="preparer-une-production"]');
const ecran = (page) => page.locator('#demarche-production-contenu');
const bouton = (ou, nom) => ou.getByRole('button', { name: nom, exact: true });
const donnees = (page, k) => page.evaluate((n) => db.getSync(cle(n), null), k);
const laProduction = async (page) => { const r = await donnees(page, 'productionEnChantier'); return (await donnees(page, 'productions')).find((p) => p.id === r.productionId); };
const coches = (page) => ecran(page).locator('.bc-etape').evaluateAll((n) => n.map((b) => b.classList.contains('bc-complet')));
const quitter = async (champ, valeur) => { await champ.fill(valeur); await champ.press('Tab'); };
/** Appuyer comme une main : 150 ms entre le contact et le lever. L'écriture du champ quitté finit pendant l'appui. */
async function presser(page, cible) {
    await expect(() => cible.scrollIntoViewIfNeeded({ timeout: 1000 })).toPass();   // un champ rempli peut redessiner l’étape
    let b = null;   // l'en-tête se resserre après un défilement : appuyer une fois la page posée
    await expect.poll(async () => { const avant = b && b.y; b = await cible.boundingBox(); return !!b && b.y === avant; }, { intervals: [250] }).toBe(true);
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { delay: 150 });
}
async function preparer(page, nom = 'Analyse 1') {
    await bouton(bloc(page), 'Commencer').click();
    await quitter(page.locator('#dp-nom'), nom);
    await page.locator('#dp-type').selectOption('travail');
    await quitter(page.locator('#dp-ponderation'), '15');
    await expect(bouton(ecran(page), 'Étape suivante : tes consignes')).toBeVisible();
}

test('écrire : la production naît avec ce que la fiche exige ; consignes, document, transmission, repli', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await capture(page, 'p-accueil');
    await bouton(bloc(page), 'Préparer mes consignes').click();
    await expect(ecran(page)).toContainText('Il manque ta production.');
    await bouton(ecran(page), 'Commencer').click();
    await quitter(page.locator('#dp-nom'), 'Analyse <i>1</i>');
    await page.locator('#dp-type').selectOption('travail');
    await quitter(page.locator('#dp-ponderation'), '150');
    await expect(ecran(page)).toContainText('Écris un nombre entier, de 1 à 100.');
    expect(await donnees(page, 'productions') || []).toEqual([]);
    expect(await coches(page)).toEqual([false, false, false]);
    await quitter(page.locator('#dp-ponderation'), '15');
    await expect(ecran(page)).toContainText('« Analyse <i>1</i> » est dans tes productions.');
    await expect.poll(() => coches(page)).toEqual([true, false, false]);
    await capture(page, 'p-production');
    const nee = await laProduction(page);
    expect(nee).toMatchObject({ titre: 'Analyse <i>1</i>', type: 'travail', ponderation: 15, dansBibliotheque: true, diagnostique: false, dateEcheance: null });
    expect(nee.coursId).toBe((await donnees(page, 'groupesCours'))[0].coursId);
    // la même, corrigée : aucune deuxième production
    await quitter(page.locator('#dp-nom'), 'Analyse 1');
    await expect.poll(async () => (await laProduction(page)).titre).toBe('Analyse 1');
    expect((await donnees(page, 'productions')).length).toBe(1);

    await bouton(ecran(page), 'Étape suivante : tes consignes').click();
    await expect(ecran(page).locator('.dg-depart')).toHaveCount(3);
    await capture(page, 'p-departs');
    await bouton(ecran(page), 'Écrire mes consignes').click();
    await expect(page.locator('#dp-objectif')).toBeFocused();
    await page.locator('#dp-objectif').fill('Dégager le <b>propos</b>.');
    await page.locator('#dp-detailTache').fill('Une citation par idée.\nUn PDF.');
    await bouton(ecran(page), 'Étape suivante : relire et transmettre').click();   // quitter le champ et changer d'écran, d'un seul geste
    await expect(ecran(page).locator('.vs-titre')).toHaveText('Relis comme ton étudiant·e');
    await expect(ecran(page)).toContainText('Il manque la tâche. Tu peux continuer et compléter plus tard.');
    await expect(ecran(page).locator('.dp-document')).toContainText('Dégager le <b>propos</b>.');
    await expect(ecran(page).locator('.dp-document')).toContainText('À préciser');
    expect(await coches(page)).toEqual([true, false, false]);
    await page.locator('#dp-transmis0').check();
    await expect(ecran(page)).toContainText('Il manque la date de remise.');
    await page.locator('#dp-date0').fill('2027-02-12');
    await expect(ecran(page).locator('.dp-document')).toContainText('12 février 2027');
    await expect(ecran(page)).toContainText('Consignes transmises. Il reste une étape à compléter.');
    await capture(page, 'p-transmettre');
    await bouton(ecran(page), 'Modifier ces consignes').click();
    await quitter(page.locator('#dp-tache'), 'Rédiger une analyse.');
    await expect.poll(() => coches(page)).toEqual([true, true, true]);
    await ecran(page).locator('.bc-etape').last().click();
    await expect(ecran(page)).toContainText('Analyse 1 est prête.');
    // le PDF : l'aperçu de Luciole, consignes seules
    await bouton(ecran(page), 'Voir et télécharger le PDF').click();
    await expect(page.locator('#modalApercuPDF')).toHaveClass(/actif/);
    await expect(page.locator('#apercuPDF-contenu')).toContainText('Rédiger une analyse.');
    await page.evaluate(() => window.fermerModalApercuPDF());
    await bouton(ecran(page), 'Revenir à l’accueil').click();
    await expect(bloc(page)).toContainText('Analyse 1 est prête');
    await capture(page, 'p-prete');
    await bouton(bloc(page), 'Préparer une autre production').click();
    await expect(bloc(page).locator('.aud-etape')).toHaveCount(3);
    expect((await donnees(page, 'productions')).length).toBe(1);
    expect((await donnees(page, 'productionEnChantier')).productionId).toBe('');
    await bouton(bloc(page), 'Commencer').click();
    await quitter(page.locator('#dp-nom'), 'Analyse 1');
    await expect(ecran(page)).toContainText('Une autre production porte déjà ce nom.');
    expect(erreurs).toEqual([]);
});

test('coller : le texte se range ; sans titres, tout va dans le détail ; la fiche suit dans les deux sens', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await preparer(page);
    await bouton(ecran(page), 'Étape suivante : tes consignes').click();
    await bouton(ecran(page), 'Remplir mes consignes avec un texte').click();
    await bouton(ecran(page), 'Répartir le texte').click();
    await expect(ecran(page)).toContainText('Colle d’abord ton texte.');
    await page.locator('#dp-colle').fill('Lis la nouvelle.\n\nObjectif : Établir le propos.');
    await capture(page, 'p-coller');
    await bouton(ecran(page), 'Répartir le texte').click();
    await expect(ecran(page)).toContainText('Luciole n’a pas reconnu toutes les parties.');
    await expect(page.locator('#dp-objectif')).toHaveValue('Établir le propos.');
    await expect(page.locator('#dp-detailTache')).toHaveValue('Lis la nouvelle.');
    await capture(page, 'p-ecrire');

    await bouton(ecran(page), 'Voir la fiche détaillée').click();
    await expect(page.locator('#productionTitre')).toHaveValue('Analyse 1');
    await expect(page.locator('#productionObjectif')).toHaveValue('Établir le propos.');
    await expect(page.locator('#conception-productions > .dg-tete .bc-etape')).toHaveCount(3);
    await page.locator('#productionTache').fill('Écrite dans la fiche');
    await page.locator('#productionTache').press('Tab');
    await expect.poll(async () => (await laProduction(page)).tache).toBe('Écrite dans la fiche');
    await page.locator('.dg-tete .bc-etape').nth(1).click();
    await expect(page.locator('#dp-tache')).toHaveValue('Écrite dans la fiche');
    await quitter(page.locator('#dp-tache'), 'Reprise ici');
    await expect.poll(() => page.evaluate(() => document.getElementById('productionTache').value)).toBe('Reprise ici');
    await expect(ecran(page)).toBeVisible();
    // la date posée ici, puis une retouche dans la fiche : rien ne se perd
    await ecran(page).locator('.bc-etape').last().click();
    await page.locator('#dp-date0').fill('2027-02-12');
    await expect.poll(async () => (await laProduction(page)).dateEcheance).toBe('2027-02-12');
    await ecran(page).locator('.bc-etape').first().click();
    await page.evaluate(() => { document.getElementById('productionActivite').value = 'avant'; });
    await bouton(ecran(page), 'Voir la fiche détaillée').click();
    await expect(page.locator('#productionActivite')).toHaveValue('');   // la fiche s'est rechargée
    await page.locator('#productionActivite').fill('Lecture');
    await page.locator('#productionActivite').press('Tab');
    await expect.poll(async () => (await laProduction(page)).activiteApprentissage).toBe('Lecture');
    const [e] = Object.values((await laProduction(page)).echeancesParGroupe);
    expect(e).toEqual({ assignee: false, date: '2027-02-12' });
    expect(erreurs).toEqual([]);
});

test('avec une IA, puis recharger ; deux groupes : une date et une case chacun', async ({ page }) => {
    const erreurs = await ouvrir(page, { groupes: 2 });
    await preparer(page);
    await bouton(ecran(page), 'Étape suivante : tes consignes').click();
    await bouton(ecran(page), 'Obtenir le guide pour mon IA').click();
    await expect(ecran(page).locator('[data-zone-skills-ia="consignes"]')).toHaveCount(1);
    await capture(page, 'p-ia');
    await page.locator('#dp-colle').fill('## Objectif\nÉtablir.\n## Tâche\nRédiger <img src=x onerror=alert(1)>.\n## Détails\n- Citer.');
    await bouton(ecran(page), 'Répartir le texte').click();
    await expect(ecran(page)).toContainText('Ton texte est réparti.');
    expect(await coches(page)).toEqual([true, true, false]);
    await page.reload();
    await attendreApplication(page);
    await page.evaluate(() => window.DemarcheProduction.aller('transmettre'));
    await expect(ecran(page).locator('img[src="x"]')).toHaveCount(0);
    await expect(ecran(page).locator('input[type="date"]')).toHaveCount(2);
    await expect(ecran(page)).toContainText('Consignes transmises, gr. 00008');
    await page.locator('#dp-date1').fill('2027-02-15');
    await page.locator('#dp-transmis1').check();
    await expect.poll(async () => (await laProduction(page)).echeancesParGroupe.GC_deux).toEqual({ assignee: true, date: '2027-02-15' });
    expect(await coches(page)).toEqual([true, true, false]);   // le groupe actif n'a encore rien reçu
    await page.locator('#dp-date0').fill('2027-02-12');
    await page.locator('#dp-transmis0').check();
    await expect.poll(() => coches(page)).toEqual([true, true, true]);
    await capture(page, 'p-deux-groupes');
    expect(erreurs).toEqual([]);
});

test('l’objectif reprend les verbes et les objectifs de la carte d’alignement, sans rien y écrire', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await preparer(page, 'Prise de sang 1');
    const carte = await page.evaluate(async () => {
        const id = db.getSync(cle('productionEnChantier'), {}).productionId;
        const pd = window.planificationDonnees, vraie = pd.lireCartes, index = pd.getIndex;
        pd.getIndex = () => Object.assign({}, index(), { cartes: [{ id: 'K', nom: 'Carte', coursId: null }] });
        pd.lireCartes = () => ({ K: { noeuds: [
            { id: 'L', type: 'lecon', titre: 'Laboratoire <b>2</b>', metadata: { objectifs: [{ id: 'o1', texte: 'Démontrer une technique <i>sûre</i>' }, { id: 'o2', texte: 'Distinguer deux sites' }] } },
            { id: 'E', type: 'evaluation', metadata: { productionId: id, objectifsServis: ['o1'], niveauCognitif: 'appliquer' } }] } });
        return typeof vraie;
    });
    expect(carte).toBe('function');
    await bouton(ecran(page), 'Étape suivante : tes consignes').click();
    await bouton(ecran(page), 'Écrire mes consignes').click();
    await expect(page.locator('#dp-niveau')).toHaveValue('appliquer');   // celui du bloc Évaluation
    await expect(page.locator('#dp-carte optgroup')).toHaveCount(2);
    await capture(page, 'p-objectif');
    await page.locator('#dp-carte').selectOption({ index: 1 });
    await expect(page.locator('#dp-objectif')).toHaveValue('Démontrer une technique <i>sûre</i>');
    await expect.poll(async () => (await laProduction(page)).objectif).toBe('Démontrer une technique <i>sûre</i>');
    await page.locator('#dp-niveau').selectOption('evaluer');
    await expect(ecran(page).locator('.dp-verbes button')).toHaveCount(10);
    await bouton(ecran(page), 'justifier').click();
    await expect(page.locator('#dp-objectif')).toHaveValue('Justifier une technique <i>sûre</i>');
    await expect(page.locator('#dp-objectif')).toBeFocused();
    await expect.poll(async () => (await laProduction(page)).objectif).toBe('Justifier une technique <i>sûre</i>');
    expect(erreurs).toEqual([]);
});

test('« Par standards » : les cibles à la place de la pondération, facultatives', async ({ page }) => {
    const erreurs = await ouvrir(page, { cibles: true });
    await expect(bloc(page)).toContainText('puis choisis les cibles qu’elle vise');
    await bouton(bloc(page), 'Commencer').click();
    await expect(page.locator('#dp-ponderation')).toHaveCount(0);
    await ecran(page).getByLabel('Dégager le <b>propos</b>').check();
    await quitter(page.locator('#dp-nom'), 'Analyse 1');
    await page.locator('#dp-type').selectOption('travail');
    await expect(bouton(ecran(page), 'Étape suivante : tes consignes')).toBeVisible();
    await capture(page, 'p-cibles');
    expect((await laProduction(page)).ciblesRenseignees).toEqual(['C1']);
    await ecran(page).getByLabel('Appuyer une idée').check();
    await ecran(page).getByLabel('Dégager le <b>propos</b>').uncheck();
    await expect.poll(async () => (await laProduction(page)).ciblesRenseignees).toEqual(['C2']);
    await expect(ecran(page).locator('.bc-etape').first()).toContainText('1 cible');
    await bouton(ecran(page), 'Étape suivante : tes consignes').click();
    await bouton(ecran(page), 'Écrire mes consignes').click();
    await quitter(page.locator('#dp-objectif'), 'Établir.');
    await ecran(page).locator('.bc-etape').last().click();
    await expect(ecran(page)).not.toContainText('de la note');
    expect(erreurs).toEqual([]);
});

test('quitter un champ en appuyant sur un bouton : le champ s’écrit et le clic compte', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await preparer(page);
    // Un nom refusé, corrigé en appuyant sur la suite : la phrase du refus s'efface sans faire bouger le bouton sous le doigt.
    await quitter(page.locator('#dp-nom'), '');
    await page.locator('#dp-nom').fill('Analyse 2');
    await presser(page, bouton(ecran(page), 'Étape suivante : tes consignes'));
    await expect(ecran(page).locator('.dg-depart')).toHaveCount(3);
    expect((await laProduction(page)).titre).toBe('Analyse 2');
    await page.evaluate(() => window.DemarcheProduction.partir('ecrire'));
    await quitter(page.locator('#dp-objectif'), 'Comparer deux textes');
    await quitter(page.locator('#dp-tache'), 'Écris');
    await page.locator('#dp-tache').fill('Rédiger une analyse');
    await presser(page, bouton(ecran(page), 'Étape suivante : relire et transmettre'));
    await page.locator('#dp-date0').fill('2027-02-10');
    await presser(page, page.locator('#dp-transmis0'));
    await expect(page.locator('#dp-transmis0')).toBeChecked();
    await expect.poll(async () => { const p = await laProduction(page); return [p.tache, p.dateEcheance]; }).toEqual(['Rédiger une analyse', '2027-02-10']);
    await expect.poll(() => coches(page)).toEqual([true, true, true]);
    expect(erreurs).toEqual([]);
});

test('la toute première production, sans classe : le nom du cours sur place, jamais « Construire une note » ; la liste vient après', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    await page.evaluate(() => { window.AccueilDemarches.basculer('preparer-une-production'); window.afficherSection('accueil'); });
    await bouton(bloc(page), 'Commencer').click();
    await capture(page, 'p-sans-classe');
    await bouton(ecran(page), 'Continuer').click();
    await expect(ecran(page).getByRole('alert')).toHaveText('Donne un nom à ton cours.');
    expect(await page.evaluate(() => db.getSync('trimestres', []) || [])).toEqual([]);
    await ecran(page).getByLabel('Nom du cours').fill('Biologie <b>humaine</b>');
    await bouton(ecran(page), 'Continuer').dblclick();
    await expect(page.locator('#section-demarche-production')).toHaveClass(/active/);
    await quitter(page.locator('#dp-nom'), 'Prise de sang');
    await page.locator('#dp-type').selectOption('travail');
    await quitter(page.locator('#dp-ponderation'), '15');
    await expect(bouton(ecran(page), 'Étape suivante : tes consignes')).toBeVisible();
    await capture(page, 'p-premiere-production');
    const groupes = await donnees(page, 'groupesCours');
    expect(groupes).toHaveLength(1);
    expect((await laProduction(page)).coursId).toBe(groupes[0].coursId);

    // La liste s'ajoute ensuite au même groupe, et la production y reste.
    await page.evaluate(() => window.DemarcheClasse.aller('classe'));
    const classe = page.locator('#section-demarche-classe');
    await expect(classe).toContainText('Biologie <b>humaine</b>');
    await capture(page, 'p-classe-sans-liste');
    await classe.locator('#vs-liste').fill('9990001, Albatros, Ada');
    await classe.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(classe.locator('.vs-succes')).toBeVisible();
    expect(await donnees(page, 'groupesCours')).toHaveLength(1);
    expect((await donnees(page, 'groupeEtudiants')).map((e) => e.coursId)).toEqual([groupes[0].coursId]);
    expect(await donnees(page, 'productions')).toHaveLength(1);
    expect(erreurs).toEqual([]);
});

test('le type choisi, puis la pondération tapée pendant que l’écriture attend : rien ne s’efface, le curseur reste', async ({ page }) => {
    await ouvrir(page);
    await bouton(bloc(page), 'Commencer').click();
    // Le nom est quitté en appuyant sur le menu « Type », dont le lever n'est jamais annoncé (un menu natif peut le garder) :
    // l'écriture du nom attend la fin de l'appui, et celle du type attend derrière elle.
    await page.locator('#dp-nom').fill('Analyse tardive');
    await page.evaluate(async () => {
        await window.DemarcheCadre.clicFini();   // le clic sur « Commencer » s'achève 50 ms après son lever : un appui trop tôt s'y confondrait
        document.getElementById('dp-type').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    });
    await page.locator('#dp-type').focus();   // le nom est quitté AVANT le choix, comme à la main
    await page.locator('#dp-type').selectOption('travail');
    await page.locator('#dp-ponderation').focus();
    await page.keyboard.type('15');
    // Le filet de `clicFini` lève l'appui après 2 s ; le type s'écrit alors, et l'écran suit dans la foulée.
    await expect.poll(async () => { const c = await donnees(page, 'productionEnChantier'); return !!(c.type || c.productionId); }).toBe(true);
    await expect(page.locator('#dp-ponderation')).toHaveValue('15');
    await expect(page.locator('#dp-ponderation')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(bouton(ecran(page), 'Étape suivante : tes consignes')).toBeVisible();
    await expect(page.locator('#dp-ponderation')).toHaveValue('15');
    expect((await laProduction(page)).ponderation).toBe(15);
    // Un artefact n'a pas de pondération : le champ part, puis revient avec sa valeur.
    await page.locator('#dp-type').selectOption('artefact-portfolio');
    await expect(page.locator('#dp-ponderation')).toHaveCount(0);
    await page.locator('#dp-type').selectOption('examen');
    await expect(page.locator('#dp-ponderation')).toHaveCount(1);
});

test('un deuxième appui commencé juste après un premier est protégé lui aussi : rien ne se redessine avant son lever', async ({ page }) => {
    await ouvrir(page);
    // Safari, 31 déc. 2026 : « Verrouiller », puis une étape touchée environ 50 ms plus tard ; le clic se perdait 4 fois sur 12.
    const suite = await page.evaluate(async () => {
        const appui = (type) => document.body.dispatchEvent(new PointerEvent(type, { bubbles: true }));
        const attendre = (ms) => new Promise((fin) => setTimeout(fin, ms));
        await window.DemarcheCadre.clicFini();
        const suite = [];
        appui('pointerdown'); appui('pointerup');
        window.DemarcheCadre.clicFini().then(() => suite.push('libre'));
        appui('pointerdown');   // dans les 50 ms du premier lever
        await attendre(200);
        suite.push('lever'); appui('pointerup');
        await window.DemarcheCadre.clicFini();
        return suite;
    });
    expect(suite).toEqual(['lever', 'libre']);
});

for (const [largeur, clair] of [[1180, false], [820, true], [390, true]]) {
    test(`rien ne déborde à ${largeur} px, chaque bouton a 44 px`, async ({ page }) => {
        await ouvrir(page, { largeur, clair, groupes: 2 });
        const juger = async (nom) => {
            expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
            const petits = await page.evaluate((s) => [...document.querySelectorAll(s)].filter((b) => b.checkVisibility() && b.offsetHeight < 44).map((b) => b.textContent || b.id), '#demarche-production-contenu button, #demarche-production-contenu select, #demarche-production-contenu input[type="date"], [data-demarche="preparer-une-production"] button');   // d'un seul tenant : un redessin entre la liste et la mesure rendait des nœuds détachés
            expect(petits).toEqual([]);
            await capture(page, `${nom}-${largeur}`);
        };
        await juger('p-accueil');
        await preparer(page); await juger('p-production');
        await bouton(ecran(page), 'Étape suivante : tes consignes').click(); await juger('p-departs');
        await bouton(ecran(page), 'Obtenir le guide pour mon IA').click(); await juger('p-ia');
        await bouton(ecran(page), 'Changer de départ').click();
        await bouton(ecran(page), 'Remplir mes consignes avec un texte').click(); await juger('p-coller');
        await page.locator('#dp-colle').fill('Objectif\nÉtablir.\nTâche\nRédiger.\nDétails\nCiter.');
        await bouton(ecran(page), 'Répartir le texte').click(); await juger('p-ecrire');
        await bouton(ecran(page), 'Étape suivante : relire et transmettre').click(); await juger('p-transmettre');
        await page.evaluate(() => window.afficherSection('accueil')); await juger('p-chantier');
    });
}
