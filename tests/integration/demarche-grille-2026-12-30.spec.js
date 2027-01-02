import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// « CONSTRUIRE UNE GRILLE », À L'ACCUEIL — 30 DÉCEMBRE 2026 (js/demarche-grille.js)
// =======================================================================
// Les trois départs, de l'accueil à la production ; ce qui est écrit, et rien avant le geste ; le retour de l'accueil.
// Fichier importé : les trois types de critères, la forme du skill. Noms fictifs. Captures : CAPTURES_DEMARCHES=<dossier>.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = process.env.CAPTURES_DEMARCHES || '';
const capture = async (page, nom) => { if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, nom + '.png'), fullPage: true }); };

async function ouvrir(page, { largeur = 1180, clair = false, trimestre = true } = {}) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c); window.AccueilDemarches.basculer('construire-une-grille'); window.afficherSection('accueil'); }, clair);
    if (trimestre) {   // un groupe d'essai naît avec son trimestre, par l'étape « Listes »
        await page.evaluate(() => window.VueSimple.aller('classe'));
        await page.locator('#vs-liste').fill('9990001, Albatros, Ada\n9990002, Baobab, Boréal');
        await page.locator('[data-action="VueSimple.creerClasse"]').click();
        await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
        await page.evaluate(() => window.afficherSection('accueil'));
    }
    return erreurs;
}
const bloc = (page) => page.locator('[data-demarche="construire-une-grille"]');
const ecran = (page) => page.locator('#demarche-grille-contenu');
const bouton = (ou, nom) => ou.getByRole('button', { name: nom, exact: true });
const commencer = (page) => bouton(bloc(page), 'Commencer').click();
const grilles = (page) => page.evaluate(() => db.getSync(cle('grillesTemplates'), []) || []);
const enChantier = (page) => page.evaluate(() => db.getSync(cle('grilleEnChantier'), null));
const laGrille = async (page) => { const e = await enChantier(page); return (await grilles(page)).find((g) => g.id === e.grilleId); };
const coches = (page) => ecran(page).locator('.bc-etape').evaluateAll((n) => n.map((b) => b.classList.contains('bc-complet')));
const sansDebordement = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);

async function creerParIdee(page, nom = 'Grille d’analyse', criteres = ['Compréhension', 'Argumentation']) {
    await commencer(page);
    await bouton(ecran(page), 'Écrire mes critères').click();
    await page.locator('#dg-nom').fill(nom);
    for (const [i, c] of criteres.entries()) {
        if (i) await bouton(ecran(page), '+ Ajouter un critère').click();
        await page.locator(`[data-dg-critere="${i}"]`).fill(c);
    }
    await bouton(ecran(page), 'Créer ma grille').click();
}
async function peser(page, poids) {
    for (const [i, p] of poids.entries()) { await page.locator(`#dg-poids-${i}`).fill(p); await page.locator(`#dg-poids-${i}`).press('Tab'); }
}

const FICHIER = (criteres, nom = 'Dissertation') => ({ name: 'grille.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ grilles: [{ id: 'GRILLE_1', nom, type: 'holistique', criteres }] })) });
const TROIS_TYPES = [
    { id: 'CR_1', nom: 'Idées <b>claires</b>', description: 'x', ponderation: 40, type: 'holistique', niveauSOLO: 'aucun', descripteurs: { parNiveau: { I: 'faible', D: 'moyen', Z: 'ailleurs' } } },
    { id: 'CR_1', nom: 'Structure', ponderation: '30', type: 'analytique' },
    { nom: 'Langue', ponderation: 30, type: 'algorithmique', formule: '' }
];

/** Appuyer comme une main : 150 ms entre le contact et le lever. L'écriture du champ quitté finit pendant l'appui. */
async function presser(page, cible) {
    await cible.scrollIntoViewIfNeeded();
    let b = null;   // l'en-tête se resserre après un défilement : appuyer une fois la page posée
    await expect.poll(async () => { const avant = b && b.y; b = await cible.boundingBox(); return !!b && b.y === avant; }, { intervals: [250] }).toBe(true);
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { delay: 150 });
}

test('une idée : rien ne s’écrit avant « Créer ma grille » ; pondération, production, repli, puis une autre grille', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const avant = (await grilles(page)).length;
    await expect(bloc(page).locator('.aud-etape')).toHaveCount(3);
    await capture(page, 'accueil-depart');
    await commencer(page);
    await expect(ecran(page).locator('.dg-depart')).toHaveCount(3);
    await capture(page, 'departs');
    await bouton(ecran(page), 'Écrire mes critères').click();
    await bouton(ecran(page), 'Créer ma grille').click();
    await expect(ecran(page).locator('.vs-erreur')).toHaveText('Écris au moins un critère.');
    await page.locator('[data-dg-critere="0"]').fill('Compréhension');
    await bouton(ecran(page), 'Créer ma grille').click();
    await expect(ecran(page).locator('.vs-erreur')).toHaveText('Donne un nom à ta grille.');
    await bouton(ecran(page), '+ Ajouter un critère').click();
    await page.locator('[data-dg-critere="1"]').fill('Argumentation');
    await page.locator('#dg-nom').fill('Grille d’analyse');
    await capture(page, 'idee');
    expect((await grilles(page)).length).toBe(avant);
    await bouton(ecran(page), 'Créer ma grille').click();

    await expect(ecran(page).locator('.vs-titre')).toHaveText('Ta pondération');
    expect((await laGrille(page)).criteres.map((c) => [c.nom, c.type, c.ponderation])).toEqual([['Compréhension', 'holistique', null], ['Argumentation', 'holistique', null]]);
    await peser(page, ['60', '30']);
    await expect(page.locator('#dg-total')).toHaveText(/90\s%.*il reste 10\s% à répartir/);
    expect(await coches(page)).toEqual([true, false, false]);
    await peser(page, ['60', '40']);
    await expect(page.locator('#dg-total')).toHaveText(/^Total : 100\s%$/);
    await expect(page.locator('#dg-echelle')).toBeVisible();
    await capture(page, 'ponderation');
    await bouton(ecran(page), 'Étape suivante : ta production').click();
    await expect(ecran(page)).toContainText('Ce cours n’a pas encore de production.');

    await page.evaluate(async () => {
        const coursId = (db.getSync(cle('groupesCours'), []) || [])[0].coursId;
        const p = (id, titre, grilleId = '') => ({ id, titre, type: 'examen', grilleId, coursId, ponderation: 10, dansBibliotheque: true });
        await window.modifierEtAnnoncer(cle('grillesTemplates'), (g) => g.concat([{ id: 'GRILLE_autre', nom: 'Autre', criteres: [], dansBibliotheque: true }]), []);
        await window.modifierEtAnnoncer(cle('productions'), () => [p('PROD_1', 'Analyse 1'), p('PROD_2', 'Analyse 2', 'GRILLE_autre')], []);
        window.DemarcheGrille.aller('production');
    });
    await expect(ecran(page).getByLabel(/Analyse 2/)).toBeDisabled();
    await expect(ecran(page)).toContainText('emploie déjà «\u00a0Autre\u00a0»');
    await ecran(page).getByLabel('Analyse 1').check();
    await expect.poll(() => coches(page)).toEqual([true, true, true]);
    await capture(page, 'production');
    await bouton(ecran(page), 'Revenir à l’accueil').click();

    await expect(bloc(page).locator('.aud-nom')).toHaveText('Grille d’analyse est prête');
    await expect(bloc(page)).toHaveClass(/repliee/);
    await capture(page, 'accueil-prete');
    await bouton(bloc(page), 'Construire une autre grille').click();
    await expect(bouton(bloc(page), 'Commencer')).toBeVisible();
    expect((await grilles(page)).some((g) => g.nom === 'Grille d’analyse')).toBe(true);
    expect(erreurs).toEqual([]);
});

test('en chantier : nommée à l’accueil ; nom et critères se corrigent sur place ; un nom pris est refusé ; elle survit au rechargement', async ({ page }) => {
    const erreurs = await ouvrir(page, { largeur: 820, clair: true });
    await creerParIdee(page);
    await ecran(page).locator('.bc-etape').first().click();
    await page.locator('[data-dg-critere="0"]').fill('Compréhension du texte');
    await page.locator('[data-dg-critere="0"]').press('Tab');
    await bouton(ecran(page), '+ Ajouter un critère').click();
    await page.locator('#dg-neuf').fill('Langue');
    await page.locator('#dg-neuf').press('Tab');
    await expect(page.locator('[data-dg-critere="2"]')).toHaveValue('Langue');
    await bouton(ecran(page), 'Retirer : Argumentation').click();
    await page.getByRole('dialog').getByRole('button', { name: 'Supprimer' }).click();
    await expect.poll(async () => (await laGrille(page)).criteres.map((c) => c.nom)).toEqual(['Compréhension du texte', 'Langue']);
    await capture(page, 'criteres-820');
    await page.evaluate(() => window.modifierEtAnnoncer(cle('grillesTemplates'), (g) => g.concat([{ id: 'GRILLE_autre', nom: 'Prise', criteres: [], dansBibliotheque: true }]), []));
    await page.locator('#dg-nom').fill('Prise');
    await page.locator('#dg-nom').press('Tab');
    await expect(page.locator('#dg-nom-retour')).toHaveText('Une autre grille porte déjà ce nom.');
    expect((await laGrille(page)).nom).toBe('Grille d’analyse');

    await page.reload();
    await attendreApplication(page);
    await page.evaluate(() => window.afficherSection('accueil'));
    await expect(bloc(page)).toContainText('En chantier : Grille d’analyse');
    await expect(bouton(bloc(page), 'Construire une autre grille')).toBeVisible();
    await capture(page, 'accueil-chantier-820');
    // supprimée ailleurs, elle ramène à l'étape 1
    await page.evaluate(() => window.modifierEtAnnoncer(cle('grillesTemplates'), (g) => g.filter((x) => x.nom === 'Prise'), []));
    await page.evaluate(() => window.afficherSection('accueil'));
    await expect(bouton(bloc(page), 'Commencer')).toBeVisible();
    expect(erreurs).toEqual([]);
});

test('le type de chaque critère : holistique au départ, choisi avant la création, changé ensuite ; le calcul mène à la fiche', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const type = (i) => page.locator(`#dg-type-${i}`);
    await commencer(page);
    await bouton(ecran(page), 'Écrire mes critères').click();
    await page.locator('#dg-nom').fill('Grille mixte');
    await page.locator('[data-dg-critere="0"]').fill('Idées');
    await expect(type(0)).toHaveValue('holistique');
    await bouton(ecran(page), '+ Ajouter un critère').click();
    await page.locator('[data-dg-critere="1"]').fill('Langue');
    await type(1).selectOption('algorithmique');
    await expect(page.locator('[data-dg-critere="1"]')).toHaveValue('Langue');   // le choix ne perd pas les noms
    await expect(page.locator('#dg-nom')).toHaveValue('Grille mixte');
    await expect(page.locator('#dg-points')).toBeEmpty();
    await capture(page, 'types-idee');
    await bouton(ecran(page), 'Créer ma grille').click();

    await expect(ecran(page).locator('.vs-titre')).toHaveText('Ta pondération');
    await expect(ecran(page)).toContainText('Langue : ce que tu comptes et le calcul de la note.');
    await capture(page, 'types-ponderation');
    await peser(page, ['60', '40']);
    const temoin = await page.evaluate(() => window.projectionAlgo.poserDefautNeuf({ type: 'algorithmique' }) || null);
    const langue = (await laGrille(page)).criteres[1];
    expect(langue.type).toBe('algorithmique');
    if (temoin && temoin.modeleProjection) expect(langue.modeleProjection).toBe(temoin.modeleProjection);
    await bouton(ecran(page), 'Régler le calcul').click();
    await expect(page.locator('#nomGrilleTemplate')).toHaveValue('Grille mixte');

    // changé après coup : le nom et la pondération restent ; un critère analytique met la grille en points, et on le dit
    await page.locator('.dg-tete .bc-etape').first().click();
    await type(0).selectOption('analytique');
    await expect(page.locator('#dg-points')).toContainText('toute la grille compte alors en points');
    expect((await laGrille(page)).criteres.map((c) => [c.nom, c.type, c.ponderation])).toEqual([['Idées', 'analytique', 60], ['Langue', 'algorithmique', 40]]);
    await capture(page, 'types-criteres');
    await ecran(page).locator('.bc-etape').nth(1).click();
    await expect(page.locator('#dg-total')).toHaveText(/100 points/);
    await expect(page.locator('#dg-echelle')).toHaveCount(0);   // plus aucun critère par niveaux
    expect(erreurs).toEqual([]);
});

test('avec une IA : l’échelle d’abord, puis le fichier ; les trois types de critères entrent assainis et se pondèrent', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await commencer(page);
    await bouton(ecran(page), 'Obtenir le guide pour mon IA').click();
    await expect(page.locator('#dg-echelle')).toBeVisible();
    await expect(ecran(page).locator('[data-zone-skills-ia="grille"] button').first()).toBeVisible();
    await capture(page, 'ia');
    const avant = (await grilles(page)).length;
    const deposer = (f) => page.locator('#dg-fichier').setInputFiles(f);
    await deposer({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('pas du json') });
    await expect(ecran(page).locator('.vs-erreur')).toContainText('ne se lit pas comme une grille');
    await deposer(FICHIER([]));
    await expect(ecran(page).locator('.vs-erreur')).toContainText('aucun critère nommé');
    expect((await grilles(page)).length).toBe(avant);

    await deposer(FICHIER(TROIS_TYPES));
    await expect(ecran(page).locator('.vs-titre')).toHaveText('Tes critères');
    await expect(page.locator('#dg-retour')).toContainText('Relis ses critères');
    await expect(page.locator('#dg-retour')).toContainText('Z');
    const g = await laGrille(page);
    expect(g.criteres.map((c) => [c.nom, c.type, c.ponderation])).toEqual([['Idées claires', 'holistique', 40], ['Structure', 'analytique', 30], ['Langue', 'algorithmique', 30]]);
    expect(new Set(g.criteres.map((c) => c.id)).size).toBe(3);
    expect(g.id).not.toBe('GRILLE_1');
    expect(g.criteres[0].descripteurs.echelleId).toBe(await page.evaluate(() => db.getSync(cle('echellesTemplates'), [])[0].id));
    expect(g.criteres[0].descripteurs.parNiveau.Z).toBe('ailleurs');
    await capture(page, 'ia-retour');

    await ecran(page).locator('.bc-etape').nth(1).click();
    await expect(ecran(page).locator('.dg-poids')).toHaveCount(3);
    await expect(page.locator('#dg-total')).toHaveText(/100 points/);
    expect((await coches(page)).slice(0, 2)).toEqual([true, true]);
    // la fiche détaillée l'ouvre, la chaîne en tête, et y ramène
    await bouton(ecran(page), 'Décrire les niveaux').click();
    await expect(page.locator('#nomGrilleTemplate')).toHaveValue('Dissertation');
    await expect(page.locator('#conception-grille-criteres > .dg-tete .bc-etape')).toHaveCount(3);
    await capture(page, 'fiche');
    await page.locator('.dg-tete .bc-etape').first().click();
    await expect(ecran(page).locator('.vs-titre')).toHaveText('Tes critères');
    await expect(page.locator('.dg-tete')).toHaveCount(0);

    // le même nom, une seconde fois : rien n'est remplacé
    await page.evaluate(() => { window.DemarcheGrille.recommencer(); window.DemarcheGrille.aller('criteres'); });
    await bouton(ecran(page), 'Obtenir le guide pour mon IA').click();
    await deposer(FICHIER(TROIS_TYPES));
    await expect(page.locator('#dg-retour')).toContainText('Relis ses critères');
    expect((await grilles(page)).filter((x) => x.nom.startsWith('Dissertation')).length).toBe(2);
    expect(erreurs).toEqual([]);
});

test('déjà une grille : « Mon matériel » s’ouvre avec la chaîne ; la grille créée là revient à la relecture', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await commencer(page);
    await bouton(ecran(page), 'Coller ma grille').click();
    await expect(page.locator('#conception-materiel > .dg-tete')).toBeVisible();
    await capture(page, 'materiel');
    // la dissection a ses propres bancs : on passe par sa fin, la confirmation
    await page.evaluate(async () => {
        await window.modifierEtAnnoncer(cle('grillesTemplates'), (g) => (g || []).concat([{ id: 'GRILLE_collee', nom: 'Collée', criteres: [{ id: 'CR_a', nom: 'Un', type: 'analytique', ponderation: 10 }], dansBibliotheque: true }]), []);
        window.materiel.montrerCreee({ nom: 'Collée', nbC: 1, ids: { grille: 'GRILLE_collee', echelle: null }, enPoints: true, totalPoints: 10, aCompleter: 0, niveaux: [] });
    });
    await expect(page.locator('#dg-nom')).toHaveValue('Collée');
    expect((await coches(page)).slice(0, 2)).toEqual([true, true]);
    // hors de la démarche, « Mon matériel » ne change pas la grille en chantier
    await page.evaluate(() => { window.naviguerVers('conception', 'materiel'); window.materiel.montrerCreee({ nom: 'x', nbC: 1, ids: { grille: 'GRILLE_ailleurs' }, enPoints: true, totalPoints: 1, aCompleter: 0, niveaux: [] }); });
    expect((await enChantier(page)).grilleId).toBe('GRILLE_collee');
    await expect(page.locator('.dg-tete')).toHaveCount(0);
    expect(erreurs).toEqual([]);
});

test('sans trimestre, le nom du cours suffit, sur place ; la nouvelle production s’ouvre avec la chaîne', async ({ page }) => {
    const erreurs = await ouvrir(page, { trimestre: false });
    await commencer(page);
    await ecran(page).getByLabel('Nom du cours').fill('Biologie');
    await bouton(ecran(page), 'Continuer').click();
    await expect(ecran(page).locator('.bc-etape')).toHaveCount(3);
    await page.evaluate(() => window.afficherSection('accueil'));
    await creerParIdee(page);
    await peser(page, ['50', '50']);
    await bouton(ecran(page), 'Étape suivante : ta production').click();
    await bouton(ecran(page), '+ Nouvelle production').click();
    await expect(page.locator('#formulaireProduction')).toBeVisible();
    await expect(page.locator('#conception-productions > .dg-tete')).toBeVisible();
    expect(erreurs).toEqual([]);
});

for (const [largeur, clair] of [[1180, false], [820, true], [390, true]]) {
    test(`rien ne déborde à ${largeur} px, chaque bouton a 44 px`, async ({ page }) => {
        await ouvrir(page, { largeur, clair });
        const juger = async (nom) => {
            await sansDebordement(page);
            // L'écran se redessine juste après un clic : la mesure se reprend tant qu'elle porte sur des boutons déjà remplacés.
            const petits = () => page.locator('#demarche-grille-contenu button:visible, #demarche-grille-contenu select:visible, [data-demarche="construire-une-grille"] button:visible').evaluateAll((n) => n.filter((b) => b.getBoundingClientRect().height < 43.9).map((b) => b.textContent));
            await expect.poll(petits).toEqual([]);
            await capture(page, `${nom}-${largeur}`);
        };
        await juger('g-accueil');
        await commencer(page); await juger('g-departs');
        await bouton(ecran(page), 'Obtenir le guide pour mon IA').click(); await expect(page.locator('#dg-fichier')).toBeAttached(); await juger('g-ia');
        await page.locator('#dg-fichier').setInputFiles(FICHIER(TROIS_TYPES));
        await expect(page.locator('#dg-nom')).toBeVisible(); await juger('g-criteres');
        for (const [i, n] of ['g-ponderation', 'g-production'].entries()) { await ecran(page).locator('.bc-etape').nth(i + 1).click(); await juger(n); }
        await page.evaluate(() => window.afficherSection('accueil')); await juger('g-chantier');
    });
}

test('une étape touchée dans les 50 ms d’un autre appui : le clic compte, la chaîne attend le lever', async ({ page }) => {
    // Verdict de la 1.317.0 : un clic sur l'étape 1 sans effet, une fois. La chaîne remplaçait le texte de l'étape pendant l'appui
    // (l'écriture du premier appui s'annonçait 50 ms après son lever) : Safari perd alors le clic. Rouge 3 fois sur 3 avant e591140db.
    await ouvrir(page);
    await creerParIdee(page);
    await expect(page.locator('#dg-poids-0')).toBeVisible();
    const b = await ecran(page).locator('.bc-etape').first().locator('.bc-label').boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.evaluate(() => {
        const appui = (type) => document.body.dispatchEvent(new PointerEvent(type, { bubbles: true }));
        appui('pointerdown'); appui('pointerup');   // un premier appui vient de finir, et son écriture s'annonce
        window.dispatchEvent(new CustomEvent('donnees-enregistrees', { detail: { cle: cle('grillesTemplates') } }));
    });
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { delay: 150 });   // la durée d'un appui de la main : c'est elle qu'on éprouve
    await expect(page.locator('#dg-nom')).toBeVisible();
});

test('quitter un champ en appuyant sur un bouton : le champ s’écrit et le clic compte', async ({ page }) => {
    await ouvrir(page);
    await creerParIdee(page);
    const premiere = ecran(page).locator('.bc-etape').first();
    const suite = ecran(page).locator('[data-dg-suite] button');
    const poids = page.locator('#dg-poids-0');
    await expect(poids).toBeVisible();
    await premiere.click();
    await page.locator('#dg-nom').fill('Autre nom');
    await presser(page, suite);
    await expect(poids).toBeVisible();
    await premiere.click();
    await bouton(ecran(page), '+ Ajouter un critère').click();
    await page.locator('#dg-neuf').fill('Langue');
    await presser(page, bouton(ecran(page), '+ Ajouter un critère'));
    await expect(page.locator('[data-on-change="DemarcheGrille.nommerCritere"]')).toHaveCount(3);
    await expect(page.locator('#dg-neuf')).toBeFocused();
    await page.locator('#dg-neuf').fill('Plan');
    await presser(page, suite);
    await expect(poids).toBeVisible();
    await expect.poll(async () => { const g = await laGrille(page); return [g.nom, g.criteres.map((c) => c.nom)]; }).toEqual(['Autre nom', ['Compréhension', 'Argumentation', 'Langue', 'Plan']]);
});
