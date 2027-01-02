import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// « PLANIFIER UN COURS », À L'ACCUEIL — 31 DÉCEMBRE 2026 (js/demarche-carte.js, js/carte-par-etapes.js)
// =======================================================================
// Les trois départs, la relecture, une carte qui en remplace une autre et le retour. Rien ne se perd : ni mémos, ni notes de séance.
// Cours, cartes et personnes fictifs. Captures : CAPTURES_DEMARCHES=<dossier>.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = process.env.CAPTURES_DEMARCHES || '';
const capture = async (page, nom) => { if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, nom + '.png'), fullPage: true }); };

const bloc1 = (id, type, reste) => Object.assign({ id, type, titre: '', description: '', x: 0, y: 0, parent: null, enfants: [], metadata: {}, cloneSourceId: null }, reste);
/** Une carte de deux leçons ; la première, garnie. */
const CARTE = { compteur: 9, compteurLiens: 0, liens: [], noeuds: [
    bloc1('planif-noeud_1', 'lecon', { titre: 'Entrer dans le <i>conte</i>', enfants: ['planif-noeud_2', 'planif-noeud_3'], metadata: { semaine: 1, rangSeance: 1, objectifs: [{ id: 'o1', texte: 'Reconnaître la <b>structure</b>' }, { id: 'o2', texte: 'Distinguer auteur et narrateur' }] } }),
    bloc1('planif-noeud_2', 'activite', { titre: 'Lecture', parent: 'planif-noeud_1', metadata: { objectifsServis: ['o1'] } }),
    bloc1('planif-noeud_3', 'evaluation', { titre: 'Analyse 1', parent: 'planif-noeud_1', metadata: { objectifsServis: ['o1'], visee: 'certificative', productionId: 'P1' } }),
    bloc1('planif-noeud_4', 'lecon', { titre: 'Le récit fantastique', x: 400, metadata: { semaine: 3, rangSeance: 1 } })] };
const MEMOS = [{ id: 'planif-memo_1', texte: 'À revoir en équipe', x: 0, y: 0, l: 240, h: 180 }];

async function ouvrir(page, { largeur = 1180, carte = false } = {}) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    await page.evaluate(() => { db.setSync('backupNePlusRappeler', 'true'); window.AccueilDemarches.basculer('planifier-un-cours'); window.VueSimple.aller('classe'); });
    await page.locator('#vs-liste').fill('9990001, Albatros, Ada\n9990002, Baobab, Boréal');
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    await page.evaluate(async ({ contenu, memos }) => {
        const coursId = (db.getSync(cle('groupesCours'), []) || [])[0].coursId;
        await modifierEtAnnoncer(cle('productions'), () => [{ id: 'P1', titre: 'Analyse 1', type: 'examen', coursId, dansBibliotheque: true }], []);
        if (contenu) {
            const pd = window.planificationDonnees;
            const id = pd.importerDepuisBibliotheque({ nom: 'Littérature – version 1', donnees: Object.assign({}, contenu, { memos }) });
            pd.definirCoursDeCarte(id, coursId);
            pd.retirerCarte('carte_1', id);   // la carte vide que l'import fait naître
            await db.set(cle('planification_seances'), { [id + '::planif-noeud_1']: { notes: 'Apporter les albums' }, [id + '::planif-noeud_4']: { notes: 'Local 12' } });
            await modifierEtAnnoncer(cle('grillesTemplates'), (l) => (l || []).concat([{ id: 'G', nom: 'Grille', dansBibliotheque: true, criteres: [{ id: 'c', nom: 'Structure', objectifs: [{ source: 'carte', carteId: id, noeudId: 'planif-noeud_1', texte: 'x' }] }] }]), []);
        }
        window.afficherSection('accueil');
    }, { contenu: carte ? CARTE : null, memos: MEMOS });
    return erreurs;
}
const bloc = (page) => page.locator('[data-demarche="planifier-un-cours"]');
const ecran = (page) => page.locator('#demarche-carte-contenu');
const bouton = (ou, nom) => ou.getByRole('button', { name: nom, exact: true });
const coches = (page) => ecran(page).locator('.bc-etape').evaluateAll((n) => n.map((b) => b.classList.contains('bc-complet')));
const cartes = (page) => page.evaluate(() => { const i = window.planificationDonnees.getIndex(); return ((i && i.cartes) || []).map((c) => ({ id: c.id, nom: c.nom, coursId: c.coursId, contenu: window.planificationDonnees.chargerCarte(c.id), active: i.active === c.id })); });
const seances = (page) => page.evaluate(() => db.getSync(cle('planification_seances'), {}));
/** Sans la carte modèle que Luciole y range elle-même. */
const bibliotheque = (page) => page.evaluate(() => window.obtenirTousLesAlignementsBibliothequeSync().filter((i) => i.nom.startsWith('Littérature – ')));
const debordement = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const deposer = (page, nom, texte) => page.locator('#dk-fichier').setInputFiles({ name: nom, mimeType: 'application/json', buffer: Buffer.from(texte) });

for (const largeur of [1180, 390]) {
    test(`monter ici, ${largeur} px : rien n'est créé avant la première leçon placée ; relire ; une modification décoche`, async ({ page }) => {
        const erreurs = await ouvrir(page, { largeur });
        await capture(page, `k-accueil-${largeur}`);
        await bouton(bloc(page), 'Commencer').click();
        await expect(ecran(page).locator('.dg-depart')).toHaveCount(3);
        await capture(page, `k-departs-${largeur}`);
        await bouton(ecran(page), 'Écrire mes leçons').click();
        await expect(page.locator('#dk-titre-0')).toBeFocused();
        expect(await cartes(page)).toEqual([]);
        await page.locator('#dk-titre-0').pressSequentially('Entrer dans le <i>conte</i>');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await page.keyboard.type('2');   // le champ de la deuxième ligne garde ce qu'on y tape pendant que la carte naît
        await expect.poll(() => coches(page)).toEqual([true, false, true]);
        await expect(ecran(page).locator('.dg-nom')).toContainText('– version 1');
        await page.locator('#dk-semaine-1').fill('99');
        await page.locator('#dk-semaine-1').press('Tab');
        await expect(ecran(page)).toContainText('Écris un numéro de semaine, de 1 à 52.');
        await page.locator('#dk-semaine-1').fill('1');
        await page.locator('#dk-titre-1').fill('Le narrateur');
        await bouton(ecran(page), 'Ajouter une leçon').click();
        await expect(ecran(page).locator('.dk-ligne')).toHaveCount(4);
        await bouton(ecran(page), 'Retirer la leçon 4').click();
        const [c, ...autres] = await cartes(page);
        expect(autres).toEqual([]);
        expect(c.contenu.noeuds.map((n) => [n.titre, n.metadata.semaine, n.metadata.rangSeance])).toEqual([['Entrer dans le <i>conte</i>', 1, 1], ['Le narrateur', 1, 2]]);
        expect(new Set(c.contenu.noeuds.map((n) => n.id)).size).toBe(2);
        await capture(page, `k-lecons-${largeur}`);
        await bouton(ecran(page), 'Étape suivante : relire ta carte').click();
        await expect(ecran(page)).toContainText('à détailler');
        await expect(ecran(page)).not.toContainText('point ouvert');
        await bouton(ecran(page), 'J’ai relu ma carte').click();
        await expect.poll(() => coches(page)).toEqual([true, true, true]);
        await page.evaluate(() => window.DemarcheCarte.aller('depart'));
        await page.locator('#dk-titre-0').fill('Le conte');
        await page.locator('#dk-titre-0').press('Tab');
        await expect.poll(() => coches(page)).toEqual([true, false, true]);
        expect(await debordement(page)).toBeLessThanOrEqual(0);
        await page.reload();
        await attendreApplication(page);
        await page.evaluate(() => window.afficherSection('accueil'));
        await expect(bloc(page)).toContainText('En chantier :');
        await expect(bloc(page)).toContainText('2 leçons');
        expect(erreurs).toEqual([]);
    });
}

test('avec une IA : la carte actuelle se télécharge sans mémos, un mauvais fichier n’ajoute rien, puis la nouvelle remplace l’ancienne et tout revient', async ({ page }) => {
    const erreurs = await ouvrir(page, { carte: true });
    const [vieille] = await cartes(page);
    await bouton(bloc(page), 'Commencer').click();
    await expect(ecran(page)).toContainText('Ce cours a déjà une carte : « Littérature – version 1 ».');
    await bouton(ecran(page), 'Obtenir le guide pour mon IA').click();
    await capture(page, 'k-ia');
    const attente = page.waitForEvent('download');
    await bouton(ecran(page), 'Télécharger ma carte actuelle').click();
    const lu = await (await attente).createReadStream();
    let texte = '';
    for await (const m of lu) texte += m;
    expect(texte).not.toContain('À revoir en équipe');
    expect(JSON.parse(texte).donnees.noeuds).toHaveLength(4);
    for (const mauvais of ['pas du JSON', '{"niveaux":[]}']) {
        await deposer(page, 'x.json', mauvais);
        await expect(ecran(page).locator('.vs-erreur')).toContainText('Luciole ne trouve pas de carte');
        expect(await cartes(page)).toHaveLength(1);
    }
    const neuf = JSON.parse(JSON.stringify(CARTE));
    neuf.noeuds.splice(3, 1, bloc1('planif-v2_lecon_9', 'lecon', { titre: 'La nouvelle', metadata: { semaine: 2, rangSeance: 1 } }), bloc1('planif-v2_x', 'inconnu'));
    delete neuf.noeuds[2].metadata.productionId;
    await deposer(page, 'c.json', JSON.stringify(Object.assign({ nom: 'Littérature – version 2' }, neuf)));
    await expect(ecran(page)).toContainText('Le fichier est lu : 2 leçons.');
    await expect(ecran(page)).toContainText('Un bloc d’un type inconnu a été laissé de côté.');
    await expect(ecran(page)).toContainText('« Littérature – version 1 » n’a pas changé.');
    await expect(ecran(page).getByRole('button', { name: 'Retirer la leçon 1' })).toHaveCount(0);   // une leçon garnie se retire dans la carte
    expect(await coches(page)).toEqual([true, false, false]);

    await bouton(ecran(page), 'Étape suivante : relire ta carte').click();
    await expect(ecran(page)).toContainText('2 points ouverts');
    await expect(ecran(page)).toContainText('Évaluation : Analyse 1 (certificative)');
    await expect(ecran(page).locator('b:not(strong)')).toHaveCount(0);
    await capture(page, 'k-relire');
    await ecran(page).getByRole('button', { name: 'Ouvrir dans la carte : Distinguer auteur et narrateur' }).first().click();
    await expect(page.locator('#conception-carte .dg-tete')).toBeVisible();
    await expect(page.locator('#planif-panneau')).toContainText('Leçon');
    await page.evaluate(() => window.DemarcheCarte.aller('relire'));
    await bouton(ecran(page), 'J’ai relu ma carte').click();
    await bouton(ecran(page), 'Étape suivante : la mettre en service').click();

    await expect(ecran(page)).toContainText('Remplacer « Littérature – version 1 » par « Littérature – version 2 » ?');
    for (const m of ['1 mémo de', '1 production reliée : Analyse 1', '1 note de séance', '1 critère de grille relié']) await expect(ecran(page).locator('.vs-rappel')).toContainText(m);
    await capture(page, 'k-remplacer');
    await bouton(ecran(page), 'Garder les deux pour l’instant').click();
    expect(await cartes(page)).toHaveLength(2);
    await bouton(bloc(page), 'Mettre en service').click();
    await bouton(ecran(page), 'Remplacer « Littérature – version 1 »').click();
    await expect(ecran(page)).toContainText('Ta carte est en service');
    expect(await coches(page)).toEqual([true, true, true]);
    await capture(page, 'k-service');
    const apres = await cartes(page);
    expect(apres.map((c) => [c.nom, c.active])).toEqual([['Littérature – version 2', true]]);
    expect(await seances(page)).toEqual({ [apres[0].id + '::planif-noeud_1']: { notes: 'Apporter les albums' } });
    const [gardee] = await bibliotheque(page);
    expect([gardee.nom, gardee.donnees.memos[0].texte, gardee.donnees.noeuds]).toEqual(['Littérature – version 1', 'À revoir en équipe', vieille.contenu.noeuds]);

    await page.reload();   // le retour survit à un rechargement
    await attendreApplication(page);
    await page.evaluate(() => window.DemarcheCarte.aller('service'));
    await bouton(ecran(page), 'Revenir à « Littérature – version 1 »').click();
    await expect(ecran(page)).toContainText('Remplacer « Littérature – version 1 »');
    const revenue = (await cartes(page)).find((c) => c.id === vieille.id);
    expect([revenue.contenu, revenue.nom, revenue.coursId]).toEqual([vieille.contenu, vieille.nom, vieille.coursId]);
    expect((await seances(page))[vieille.id + '::planif-noeud_4']).toEqual({ notes: 'Local 12' });
    await bouton(ecran(page), 'Remplacer « Littérature – version 1 »').click();   // une seconde fois : pas de doublon en bibliothèque
    await expect(ecran(page)).toContainText('Ta carte est en service');
    expect(await bibliotheque(page)).toHaveLength(1);

    await page.evaluate(() => window.afficherSection('accueil'));
    await expect(bloc(page)).toContainText('« Littérature – version 2 »'.slice(2, -2) + ' est en service');
    await bouton(bloc(page), 'Préparer une nouvelle version').click();
    await expect(bouton(bloc(page), 'Commencer')).toBeVisible();
    expect(await cartes(page)).toHaveLength(1);
    expect(erreurs).toEqual([]);
});

test('reprendre : une copie de la bibliothèque, l’original intact ; la carte actuelle telle quelle', async ({ page }) => {
    const erreurs = await ouvrir(page, { carte: true });
    await page.evaluate((donnees) => window.ajouterAlignementALaBibliotheque({ id: 'ALI_X', nom: 'Littérature – version 1', dateCreation: '2026-01-01', dansBibliotheque: true, donnees }), CARTE);
    await page.evaluate(() => window.VueSimple && window.afficherSection('accueil'));
    await bouton(bloc(page), 'Commencer').click();
    await bouton(ecran(page), 'Choisir une carte').click();
    await expect(ecran(page)).toContainText('Ta bibliothèque · 2 leçons');
    await capture(page, 'k-reprendre');
    await bouton(ecran(page), 'En faire une copie : Littérature – version 1').click();
    await expect(ecran(page)).toContainText('Ta copie est prête.');
    await page.locator('#dk-titre-1').fill('Autre titre');
    await page.locator('#dk-titre-1').press('Tab');
    await expect.poll(async () => (await cartes(page)).map((c) => [c.nom, c.contenu.noeuds[3].titre])).toEqual([['Littérature – version 1', 'Le récit fantastique'], ['Littérature – version 1 (2)', 'Autre titre']]);
    expect((await bibliotheque(page))[0].donnees.noeuds[3].titre).toBe('Le récit fantastique');
    await page.evaluate(() => window.DemarcheCarte.recommencer());
    await page.evaluate(() => window.DemarcheCarte.aller('depart'));
    await bouton(ecran(page), 'La relire telle quelle').click();
    await expect(ecran(page)).toContainText('C’est ta carte actuelle');
    expect(await cartes(page)).toHaveLength(2);
    expect(erreurs).toEqual([]);
});

test('la carte ouverte en mémoire ne remet pas l’état d’avant', async ({ page }) => {
    const erreurs = await ouvrir(page, { carte: true });
    await page.evaluate(() => { window.DemarcheCarte.aller('depart'); return window.DemarcheCarte.garderCelleCi(); });
    await bouton(ecran(page), 'Ouvrir la carte complète').click();
    await expect(page.locator('#conception-carte .dg-tete')).toBeVisible();
    // La carte se charge 100 ms après l'affichage (navigation.js) : sans cette attente, l'essai enregistrait une mémoire vide.
    await expect.poll(() => page.evaluate(() => window.planificationCarte.etat.noeuds.size)).toBe(4);
    await page.evaluate(() => window.DemarcheCarte.aller('depart'));
    await page.locator('#dk-titre-1').fill('Titre neuf');
    await page.locator('#dk-titre-1').press('Tab');
    await expect.poll(async () => (await cartes(page))[0].contenu.noeuds[3].titre).toBe('Titre neuf');
    await page.evaluate(() => window.planificationCarte.sauvegarder());
    const [c] = await cartes(page);
    expect([c.contenu.noeuds[3].titre, c.contenu.memos[0].texte]).toEqual(['Titre neuf', 'À revoir en équipe']);
    expect(erreurs).toEqual([]);
});

test('reprendre une carte d’un autre trimestre : elle prend le cours d’ici, l’autre trimestre reste intact', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await page.evaluate((contenu) => {
        db.setSync('trimestres', (db.getSync('trimestres', []) || []).concat([{ id: 'H2025', nom: 'Hiver 2025', actif: false }]));
        db.setSync('H2025_planification_mindmap', { index: { active: 'carte_1', compteurCartes: 1, cartes: [{ id: 'carte_1', nom: 'Littérature H25', coursId: 'COURS_AILLEURS' }] }, cartes: { carte_1: contenu } });
        db.setSync('H2025_planification_seances', { 'carte_1::planif-noeud_4': { notes: 'Local 12' } });
    }, CARTE);
    await bouton(bloc(page), 'Commencer').click();
    await bouton(ecran(page), 'Choisir une carte').click();
    await expect(ecran(page)).toContainText('Hiver 2025 · 2 leçons');
    await bouton(ecran(page), 'En faire une copie : Littérature H25').click();
    await expect(ecran(page)).toContainText('Ta copie est prête.');
    const [c, ...autres] = await cartes(page);
    expect([autres.length, c.nom, c.contenu.noeuds.length]).toEqual([0, 'Littérature H25', 4]);
    expect(c.coursId).toBe(await page.evaluate(() => db.getSync(cle('groupesCours'), [])[0].coursId));
    expect((await seances(page))[c.id + '::planif-noeud_4']).toEqual({ notes: 'Local 12' });
    expect(await page.evaluate(() => db.getSync('H2025_planification_mindmap', null).cartes.carte_1)).toEqual(CARTE);
    expect(erreurs).toEqual([]);
});
