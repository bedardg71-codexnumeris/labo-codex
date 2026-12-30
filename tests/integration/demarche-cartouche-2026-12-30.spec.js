import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// « CONSTRUIRE UNE CARTOUCHE », À L'ACCUEIL — 30 DÉCEMBRE 2026 (js/demarche-cartouche.js)
// =======================================================================
// Les trois départs, de la production à l'association ; ce qui est écrit, et rien avant le geste ; les critères algorithmiques.
// Le fichier importé est le modèle que Luciole vient de télécharger, rempli ligne par ligne. Noms fictifs. Captures : CAPTURES_DEMARCHES=<dossier>.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = process.env.CAPTURES_DEMARCHES || '';
const capture = async (page, nom) => { if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, nom + '.png'), fullPage: true }); };

async function ouvrir(page, { largeur = 1180, clair = false } = {}) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c); window.AccueilDemarches.basculer('construire-une-cartouche'); window.VueSimple.aller('classe'); }, clair);
    await page.locator('#vs-liste').fill('9990001, Albatros, Ada\n9990002, Baobab, Boréal');
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    await page.evaluate(async () => {
        const coursId = (db.getSync(cle('groupesCours'), []) || [])[0].coursId;
        const niveaux = [['I', 'Incomplet', 0, 64], ['D', 'Développement', 65, 74], ['M', 'Maîtrise', 75, 100]].map(([code, nom, min, max]) => ({ code, nom, min, max }));
        const c = (id, nom, type) => ({ id, nom, type, ponderation: 30 });
        const g = (id, nom, criteres) => ({ id, nom, criteres, dansBibliotheque: true });
        const p = (id, titre, grilleId, reste) => Object.assign({ id, titre, type: 'examen', grilleId, coursId, ponderation: 10, dansBibliotheque: true, echelleId: 'ECH' }, reste);
        await modifierEtAnnoncer(cle('echellesTemplates'), (l) => (l || []).concat([{ id: 'ECH', nom: 'Trois niveaux', niveaux, dansBibliotheque: true }]), []);
        await modifierEtAnnoncer(cle('grillesTemplates'), (l) => (l || []).concat([
            g('G1', 'Grille <i>d’analyse</i>', [c('CR_a', 'Compréhension', 'holistique'), c('CR_b', 'Structure', 'holistique'), c('CR_l', 'Langue', 'algorithmique')]),
            g('G2', 'Autre grille', [c('CR_x', 'Structure', 'holistique')]), g('G3', 'Dictée', [c('CR_d', 'Langue', 'algorithmique')])]), []);
        await modifierEtAnnoncer(cle('cartouches_G1'), () => [{ id: 'CART_A2', nom: 'Cartouche Analyse 2', grilleId: 'G1', echelleId: 'ECH', contexte: 'Contexte de l’autre', dansBibliotheque: true,
            criteres: [{ id: 'CR_a', nom: 'Compréhension' }, { id: 'CR_b', nom: 'Structure' }, { id: 'CR_l', nom: 'Langue' }], niveaux: niveaux.map(({ code, nom }) => ({ code, nom })),
            commentaires: { CR_a_I: 'Repris un', CR_a_D: 'Repris deux', CR_b_M: 'Repris trois', CR_l_I: 'Écrit dans la fiche' } }], []);
        await modifierEtAnnoncer(cle('productions'), () => [p('P1', 'Analyse 1', 'G1', { tache: 'Analyse le poème.' }), p('P2', 'Analyse 2', 'G1', { cartoucheId: 'CART_A2' }), p('P3', 'Dissertation', ''),
            p('P4', 'Exposé', 'G2', { echelleId: '' }), p('P5', 'Dictée', 'G3')], []);
        window.afficherSection('accueil');
    });
    return erreurs;
}
const bloc = (page) => page.locator('[data-demarche="construire-une-cartouche"]');
const ecran = (page) => page.locator('#demarche-cartouche-contenu');
const bouton = (ou, nom) => ou.getByRole('button', { name: nom, exact: true });
const titre = (page, mot) => expect(ecran(page).locator('.vs-titre')).toHaveText(mot);
const choisir = async (page, nom) => { await bouton(bloc(page), 'Choisir la production').click(); await ecran(page).getByLabel(nom).check(); };
const donnees = (page, k) => page.evaluate((n) => db.getSync(cle(n), null), k);
const laCartouche = async (page, g = 'G1') => { const r = await donnees(page, 'cartoucheEnChantier'); return (await donnees(page, 'cartouches_' + g)).find((c) => c.id === r.cartoucheId); };
const coches = (page) => ecran(page).locator('.bc-etape').evaluateAll((n) => n.map((b) => b.classList.contains('bc-complet')));
const onglet = (page, nom) => ecran(page).locator('.dc-critere', { hasText: nom });

/** Appuyer comme une main : 150 ms entre le contact et le lever. L'écriture du champ quitté finit pendant l'appui. */
async function presser(page, cible) {
    await cible.scrollIntoViewIfNeeded();
    let b = null;   // l'en-tête se resserre après un défilement : appuyer une fois la page posée
    await expect.poll(async () => { const avant = b && b.y; b = await cible.boundingBox(); return !!b && b.y === avant; }, { intervals: [250] }).toBe(true);
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(150);
    await page.mouse.up();
}

test('écrire : rien n’existe avant le premier commentaire ; relecture, association, repli, puis une autre', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await capture(page, 'c-accueil');
    await choisir(page, /Analyse 1/);
    await expect(ecran(page).locator('.dc-repris')).toContainText('Grille <i>d’analyse</i>, 3 critères');
    await expect(ecran(page).locator('.dc-repris')).toContainText('Trois niveaux, 3 niveaux');
    await expect(page.locator('#dc-nom')).toHaveValue('Cartouche Analyse 1');
    await page.locator('#dc-nom').fill('Cartouche Analyse 2');
    await page.locator('#dc-nom').press('Tab');
    await expect(page.locator('#dc-nom-retour')).toContainText('porte déjà ce nom');
    await page.locator('#dc-nom').fill('Ma cartouche');
    await capture(page, 'c-production');
    await bouton(ecran(page), 'Étape suivante : tes commentaires').click();
    await expect(ecran(page).locator('.dg-depart')).toHaveCount(3);
    await capture(page, 'c-departs');
    await bouton(ecran(page), 'Écrire mes commentaires').click();
    await expect(page.locator('#dc-t0')).toBeFocused();
    await expect(ecran(page)).toContainText('Langue : son commentaire s’écrit à partir du comptage effectué.');
    await expect(ecran(page).locator('.dc-critere')).toHaveCount(2);
    expect((await donnees(page, 'cartouches_G1')).length).toBe(1);

    await page.locator('#dc-t0').fill('Tu racontes le <b>texte</b>.');
    await page.locator('#dc-t1').fill('Tu dégages le sens.');
    await page.locator('#dc-t2').fill('Tu interprètes.');
    await onglet(page, 'Structure').click();          // quitter le champ et changer d'écran, d'un seul geste
    await expect(onglet(page, 'Compréhension').locator('small')).toHaveText('3 sur 3');
    await expect(page.locator('#dc-t0')).toHaveValue('');
    expect((await laCartouche(page)).nom).toBe('Ma cartouche');
    expect((await laCartouche(page)).commentaires).toEqual({ CR_a_I: 'Tu racontes le <b>texte</b>.', CR_a_D: 'Tu dégages le sens.', CR_a_M: 'Tu interprètes.' });
    await page.locator('#dc-t0').fill('Tes idées se mêlent.');
    await page.locator('#dc-t1').fill('Une idée par paragraphe.');
    await capture(page, 'c-ecrire');
    await bouton(ecran(page), 'Étape suivante : relire et associer').click();
    await titre(page, 'Relis comme ton étudiant·e');
    await expect(ecran(page).locator('.dc-lu dd').first()).toHaveText('Tu racontes le <b>texte</b>.');
    await expect(ecran(page)).toContainText('Une case est vide.');
    expect(await coches(page)).toEqual([true, false, false]);
    await capture(page, 'c-relire');
    expect((await donnees(page, 'productions'))[0].cartoucheId).toBeFalsy();
    await bouton(ecran(page), 'Associer à Analyse 1').click();
    await expect(ecran(page)).toContainText('Ma cartouche est associée à Analyse 1.');
    expect((await donnees(page, 'productions'))[0].cartoucheId).toBe((await laCartouche(page)).id);
    expect((await donnees(page, 'cartouches_G1')).length).toBe(2);
    await bouton(ecran(page), 'Revenir à l’accueil').click();
    await expect(bloc(page)).toContainText('Ma cartouche est prête');
    await expect(bloc(page)).toContainText('5 sur 6');
    await capture(page, 'c-prete');
    await bouton(bloc(page), 'Construire une autre cartouche').click();
    await expect(bloc(page).locator('.aud-etape')).toHaveCount(3);
    expect((await donnees(page, 'cartouches_G1')).length).toBe(2);
    expect(erreurs).toEqual([]);
});

test('reprendre : une copie, l’originale intacte ; la question avant de remplacer ; la fiche suit', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await choisir(page, /Analyse 2/);
    await expect(page.locator('#dc-nom')).toHaveValue('Cartouche Analyse 2 (2)');
    const avant = (await donnees(page, 'cartouches_G1'))[0];
    await bouton(ecran(page), 'Étape suivante : tes commentaires').click();
    await bouton(ecran(page), 'Choisir la cartouche').click();
    await expect(ecran(page)).toContainText('Même grille · 3 commentaires sur 6');
    await capture(page, 'c-reprendre');
    await bouton(ecran(page), 'Reprendre cette cartouche').click();
    await expect(page.locator('#dc-t0')).toHaveValue('Repris un');
    await expect(ecran(page)).toContainText('Ta copie est prête.');
    const copie = await laCartouche(page);
    expect(copie.commentaires).toEqual({ CR_a_I: 'Repris un', CR_a_D: 'Repris deux', CR_b_M: 'Repris trois' });
    expect(copie.contexte).toBe('');
    expect((await donnees(page, 'cartouches_G1'))[0]).toEqual(avant);

    await bouton(ecran(page), 'Étape suivante : relire et associer').click();
    await bouton(ecran(page), 'Associer à Analyse 2').click();
    await expect(ecran(page)).toContainText('Analyse 2 utilise déjà « Cartouche Analyse 2 »');
    await capture(page, 'c-remplacer');
    await bouton(ecran(page), 'Garder l’actuelle').click();
    expect((await donnees(page, 'productions'))[1].cartoucheId).toBe('CART_A2');
    await bouton(ecran(page), 'Associer à Analyse 2').click();
    await bouton(ecran(page), 'Remplacer').click();
    await expect.poll(async () => (await donnees(page, 'productions'))[1].cartoucheId).toBe(copie.id);   // l'écriture finit après le clic

    // la fiche détaillée : la chaîne en tête, les cases algorithmiques hors du compte
    await ecran(page).locator('.bc-etape').nth(1).click();
    await bouton(ecran(page), 'Voir la fiche détaillée').click();
    await expect(page.locator('#nomCartouche')).toHaveValue('Cartouche Analyse 2 (2)');
    await expect(page.locator('#conception-retroactions > .dg-tete .bc-etape')).toHaveCount(3);
    await expect(page.locator('#chaineCartouche')).toContainText('3 sur 6');
    await expect(page.locator('#matriceContainer textarea[data-hors-compte]')).toHaveCount(3);
    await capture(page, 'c-fiche');
    await page.locator('#comm_CR_a_M').fill('Écrit dans la fiche');
    await page.locator('#comm_CR_a_M').press('Tab');
    await expect(page.locator('.dg-tete')).toContainText('4 sur 6');
    await page.locator('.dg-tete .bc-etape').nth(1).click();
    await expect(page.locator('#dc-t2')).toHaveValue('Écrit dans la fiche');
    await expect(page.locator('.dg-tete')).toHaveCount(0);
    // et l'inverse : ce qui s'écrit ici arrive dans la fiche restée ouverte
    await page.locator('#dc-t2').fill('Repris ici');
    await page.locator('#dc-t2').press('Tab');
    await expect.poll(() => page.evaluate(() => window.cartoucheActuel.commentaires.CR_a_M)).toBe('Repris ici');
    expect(erreurs).toEqual([]);
});

test('avec une IA : le modèle téléchargé, rempli, revient dans ses cases ; un mauvais fichier n’écrit rien', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await choisir(page, /Analyse 1/);
    await bouton(ecran(page), 'Étape suivante : tes commentaires').click();
    await bouton(ecran(page), 'Préparer la rencontre').click();
    await expect(ecran(page).locator('[data-zone-skills-ia="cartouche"]')).toBeVisible();
    await capture(page, 'c-ia');
    const [fichier] = await Promise.all([page.waitForEvent('download'), bouton(ecran(page), 'Télécharger mon modèle').click()]);
    const modele = readFileSync(await fichier.path(), 'utf8');
    expect(modele).toContain('Analyse le poème.');
    expect(modele).toContain('Production : Analyse 1');
    expect(modele).not.toContain('Langue');
    const deposer = (texte) => page.locator('#dc-fichier').setInputFiles({ name: 'cartouche.md', mimeType: 'text/markdown', buffer: Buffer.from(texte) });
    await deposer('Bonjour, voici ta cartouche.');
    await expect(ecran(page).locator('.vs-erreur')).toContainText('Aucun commentaire de ce fichier');
    expect((await donnees(page, 'cartouches_G1')).length).toBe(1);
    let i = 0;
    await deposer(modele.replace(/^(\*\*.+ \([IDM]\)\*\* : )$/gm, (l) => `${l}Commentaire <img src=x onerror=alert(1)> ${++i}.`) + '\n\n**Style (I)** : ailleurs.');
    await expect(ecran(page)).toContainText('6 commentaires rangés sur 6.');
    await expect(ecran(page)).toContainText('« Style »');
    await expect(ecran(page).locator('img[src="x"]')).toHaveCount(0);
    expect(Object.keys((await laCartouche(page)).commentaires).sort()).toEqual(['CR_a_D', 'CR_a_I', 'CR_a_M', 'CR_b_D', 'CR_b_I', 'CR_b_M']);
    expect((await coches(page)).slice(0, 2)).toEqual([true, true]);
    await capture(page, 'c-ia-retour');
    // recharger : le chantier est là
    await page.reload();
    await attendreApplication(page);
    await page.evaluate(() => window.DemarcheCartouche.aller('commentaires'));
    await expect(page.locator('#dc-t0')).toHaveValue(/Commentaire .* 1\./);
    expect(erreurs).toEqual([]);
});

test('sans grille, sans échelle, ou rien que des critères algorithmiques ; changer de production', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await choisir(page, /Dissertation/);
    await expect(ecran(page)).toContainText('Il lui faut d’abord une grille');
    expect(await coches(page)).toEqual([false, false, false]);
    await ecran(page).getByLabel(/Dictée/).check();
    await expect(ecran(page)).toContainText('cette production n’a pas besoin d’une cartouche');
    await ecran(page).getByLabel(/Exposé/).check();
    await expect(page.locator('#dc-nom')).toHaveCount(0);
    await page.locator('#dc-echelle').selectOption('ECH');
    await expect(page.locator('#dc-nom')).toHaveValue('Cartouche Exposé');
    await bouton(ecran(page), 'Étape suivante : tes commentaires').click();
    await bouton(ecran(page), 'Choisir la cartouche').click();
    await expect(ecran(page)).toContainText('Grille : Grille <i>d’analyse</i> · 1 commentaire sur 3');
    await bouton(ecran(page), 'Reprendre cette cartouche').click();
    await expect(page.locator('#dc-t2')).toHaveValue('Repris trois');
    expect((await laCartouche(page, 'G2')).echelleId).toBe('ECH');
    expect((await donnees(page, 'productions'))[3].echelleId).toBe('');
    // une production d'une autre grille : la cartouche reste rangée, le chantier repart
    await ecran(page).locator('.bc-etape').first().click();
    await ecran(page).getByLabel(/Analyse 1/).check();
    await expect(page.locator('#dc-nom')).toHaveValue('Cartouche Analyse 1');
    expect((await donnees(page, 'cartoucheEnChantier')).cartoucheId).toBe('');
    expect((await donnees(page, 'cartouches_G2')).length).toBe(1);
    // vers la grille, puis une production neuve
    await ecran(page).getByLabel(/Dissertation/).check();
    await bouton(ecran(page), 'Construire une grille').click();
    await expect(page.locator('#demarche-grille-contenu')).toBeVisible();
    await page.evaluate(() => window.DemarcheCartouche.aller('production'));
    await bouton(ecran(page), '+ Nouvelle production').click();
    await expect(page.locator('#formulaireProduction')).toBeVisible();
    await expect(page.locator('#conception-productions > .dg-tete')).toContainText('Construire une cartouche');
    expect(erreurs).toEqual([]);
});

for (const [largeur, clair] of [[1180, false], [820, true], [390, true]]) {
    test(`rien ne déborde à ${largeur} px, chaque bouton a 44 px`, async ({ page }) => {
        await ouvrir(page, { largeur, clair });
        const juger = async (nom) => {
            expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
            const petits = () => page.locator('#demarche-cartouche-contenu button:visible, #demarche-cartouche-contenu select:visible, [data-demarche="construire-une-cartouche"] button:visible').evaluateAll((n) => n.filter((b) => b.getBoundingClientRect().height < 43.9).map((b) => b.textContent));   // reprise si l'écran vient de se redessiner
            await expect.poll(petits).toEqual([]);
            await capture(page, `${nom}-${largeur}`);
        };
        await juger('c-accueil');
        await choisir(page, /Analyse 2/); await juger('c-production');
        await bouton(ecran(page), 'Étape suivante : tes commentaires').click(); await juger('c-departs');
        await bouton(ecran(page), 'Préparer la rencontre').click(); await juger('c-ia');
        await bouton(ecran(page), 'Changer de départ').click();
        await bouton(ecran(page), 'Choisir la cartouche').click(); await juger('c-reprendre');
        await bouton(ecran(page), 'Reprendre cette cartouche').click();
        await expect(page.locator('#dc-t0')).toBeVisible(); await juger('c-ecrire');
        await bouton(ecran(page), 'Étape suivante : relire et associer').click();
        await bouton(ecran(page), 'Associer à Analyse 2').click(); await juger('c-relire');
        await page.evaluate(() => window.afficherSection('accueil')); await juger('c-chantier');
    });
}

test('quitter le nom en appuyant sur « Étape suivante » : le nom s’écrit et le clic compte', async ({ page }) => {
    await ouvrir(page);
    await choisir(page, /Analyse 1/);
    await page.locator('#dc-nom').fill('Cartouche Analyse 2');
    await page.locator('#dc-nom').press('Tab');
    await expect(page.locator('#dc-nom-retour')).toContainText('porte déjà ce nom');
    await page.locator('#dc-nom').fill('Ma cartouche');
    await presser(page, bouton(ecran(page), 'Étape suivante : tes commentaires'));
    await expect(ecran(page).locator('.dg-depart')).toHaveCount(3);
    expect((await donnees(page, 'cartoucheEnChantier')).nom).toBe('Ma cartouche');
});
