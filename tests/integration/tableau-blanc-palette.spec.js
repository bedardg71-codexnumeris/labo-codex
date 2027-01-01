// Tableau blanc, lot E2-a (31 déc. 2026) — LA PALETTE DE SIGNES ET L'ATELIER, sur la vraie page et la vraie base.
//
// Jugé ici :
//   1. la palette : fermée à l'ouverture d'un tableau, ouverte par « Signes », du côté de la préférence, encore là
//      avec « Optimiser l'espace » ; cinq collections, leurs catégories, « Mes signes » et « Schémas » partout ;
//      toucher un signe le pose, pris ; une catégorie repliée le reste ;
//   2. l'atelier : sa surface à part (aucune clé de trimestre), ses pièces, « Grouper », « Dégrouper », un trait du
//      stylo dans un signe ; « Garder comme signe » et « Garder comme schéma » ; le retour au tableau d'où l'on vient ;
//   3. un signe gardé se pose sur un tableau avec le même dessin, et tient après rechargement ;
//   4. la fenêtre « Signes et catégories » : créer, nommer, afficher, ordonner, retirer et remettre ; supprimer une
//      catégorie ne perd aucun signe ;
//   5. en démo : rien n'entre ; en trimestre clos : la palette ne pose rien.
//
// DOSSIER_CAPTURES=<dossier> : enregistre la palette, l'atelier et la fenêtre.
// PAS jugé ici : Safari, l'iPad, le Pencil. Break-tests : dits au rapport du lot (§ preuves).
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { fichiersEnBaseSousWebkit } from './harness/fichiers-en-base-webkit.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const CAPTURES = process.env.DOSSIER_CAPTURES || '';

test.use({ viewport: { width: 1180, height: 820 } });

const TRIMESTRES = [
    { id: 'h2027', nom: 'Hiver 2027', session: 'H', annee: '2027', actif: true },
    { id: 'e2026', nom: 'Été 2026', session: 'E', annee: '2026', actif: false, archive: true, dateFin: '2026-08-20' }
];
const COURS = [{ id: 'C_BANC_1', codeCours: '601-101', nomCours: 'Cours du banc' }];
const ESPACE = {
    trimestres: TRIMESTRES, trimestreActif: 'h2027', cours: COURS,
    h2027_groupesCours: [{ id: 'GC_A', coursId: 'C_BANC_1', groupeNum: '00001', trimestreId: 'h2027', actif: true }],
    e2026_groupesCours: [{ id: 'GC_ETE', coursId: 'C_BANC_1', groupeNum: '00005', trimestreId: 'e2026', actif: true }]
};
const EXEMPLES = ['TX_cinema', 'TX_chimie', 'TX_physique', 'TX_genie', 'TX_circulation', 'TX_ecosysteme'];
const SCENE = '#model-tableau-scene';
const FENETRE = '#modalBibliothequeTableaux';
const GROUPE = 'Exemples de Luciole';

async function preparer(page) {
    await page.evaluate(() => {
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
        if (window.Codex) window.Codex.proposerAvantSuppression = async () => true;
    });
}
async function recharger(page) {
    await page.reload();
    await attendreApplication(page);
    await preparer(page);
}
async function demarrer(page, espace = ESPACE) {
    await fichiersEnBaseSousWebkit(page);
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async (donnees) => {
        Object.keys(donnees).forEach((k) => db.setSync(k, donnees[k]));
        await db.flush();
    }, espace);
    await recharger(page);
}
async function ouvrirLOutil(page) {
    await page.evaluate(() => { afficherSection('animation'); });
    await expect(page.locator('#model-toolbar')).toBeVisible();
}
async function activer(page, id) {
    await page.evaluate(async (id) => {
        db.setSync('trimestres', (db.getSync('trimestres', []) || []).map((t) => Object.assign({}, t, { actif: t.id === id })));
        db.setSync('trimestreActif', id);
        await db.flush();
    }, id);
    await recharger(page);
}
const erreurs = (page) => { const e = []; page.on('pageerror', (x) => e.push(String(x))); return e; };
const ouvert = (page) => page.evaluate(() => {
    const t = window.modelisation.tableauOuvert();
    return t ? { id: t.id, aEnregistrer: t.aEnregistrer } : null;
});
const objets = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.contenu().objets);
const signes = async (page) => (await objets(page)).filter((o) => o.k === 'signe');
const choisir = (page, id) => page.evaluate((id) => { window.travauxOutils.setOutilActif(id); }, id);
const peint = (page, couche) => page.evaluate((couche) => {
    const c = document.querySelector('#model-tableau-scene canvas.tableau-couche-' + couche);
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n;
}, couche);
const cles = (page) => page.evaluate(async () => {
    await db.flush();
    const sortie = {};
    for (const k of db.keysSync().sort()) sortie[k] = JSON.stringify(await db.get(k, null));
    return sortie;
});
/** Un point du tableau, à l'écran. */
async function aLEcran(page, x, y) {
    const v = await page.evaluate(() => window.modelisation.tableauOuvert().moteur.vue());
    const r = await page.locator(SCENE).boundingBox();
    return [r.x + (x - v.x) * v.z, r.y + (y - v.y) * v.z];
}
const boiteDe = (page, id) => page.evaluate((id) => {
    const o = window.modelisation.tableauOuvert().moteur.contenu().objets.filter((x) => x.id === id)[0];
    return o ? window.TableauBlancSignes.boite(o) : null;
}, id);
async function glisser(page, de, vers) {
    const a = await aLEcran(page, de[0], de[1]), b = await aLEcran(page, vers[0], vers[1]);
    await page.mouse.move(a[0], a[1]);
    await page.mouse.down();
    await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 4 });
    await page.mouse.move(b[0], b[1], { steps: 4 });
    await page.mouse.up();
}
async function cliquer(page, x, y) {
    const p = await aLEcran(page, x, y);
    await page.mouse.click(p[0], p[1]);
}
async function nouveauTableau(page) {
    const avant = await ouvert(page);
    await page.locator('#model-btn-tableaux').click();
    await page.locator('#model-tableaux-dropdown .tableau-menu-nouveau').click();
    await expect.poll(async () => { const o = await ouvert(page); return o && (!avant || o.id !== avant.id) ? o.id : null; }).not.toBeNull();
    await expect(page.locator(SCENE)).toBeVisible();
    return (await ouvert(page)).id;
}
async function attendreEnregistre(page) {
    await expect.poll(async () => (await ouvert(page)).aEnregistrer, { timeout: 8000 }).toBe(false);
    await page.evaluate(() => db.flush());
}
async function ouvrirLaBibliotheque(page) {
    await page.locator('#model-btn-tableaux').click();
    await page.locator('#model-menu-bibliotheque').click();
    await expect(page.locator(FENETRE)).toBeVisible();
}
const boutonUtiliser = (page, id) => page.locator(FENETRE + ' [data-action="tableauBlancBibliotheque.utiliser"][data-param="' + id + '"]');
const rangeesDesExemples = (page) => page.locator('#listeTableauxModeles .biblio2-rangee[data-groupe="' + GROUPE + '"]');
async function utiliser(page, id) {
    const avant = await ouvert(page);
    await ouvrirLaBibliotheque(page);
    await boutonUtiliser(page, id).click();
    await expect(page.locator(FENETRE)).toBeHidden();
    await expect.poll(async () => { const o = await ouvert(page); return o && (!avant || o.id !== avant.id) ? o.id : null; }).not.toBeNull();
    await expect.poll(async () => (await objets(page)).length).toBeGreaterThan(10);
    return (await ouvert(page)).id;
}

const PALETTE = '#tableau-palette-signes';
const BANDE = '#model-atelier-bande';
const REGLAGES = '#modalSignesEtCategories';
const selection = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.selection().map((o) => o.id));
const signesGardes = (page) => page.evaluate(() => db.getSync('signesTableauBlanc', []));
const reglages = (page) => page.evaluate(() => db.getSync('signesReglages', null));
const clesDesSignes = (page) => page.evaluate(() => db.keysSync().filter((k) => /^signes/.test(k)).sort());
const tetes = (page) => page.locator(PALETTE + ' .tableau-signes-tete span:nth-child(2)').allTextContents();
const caseDe = (page, nom) => page.locator(PALETTE + ' .tableau-signe', { has: page.locator('.tableau-signe-nom', { hasText: new RegExp('^' + nom + '$') }) });
const sansIds = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === 'id' || k === 'x' || k === 'y' ? undefined : v)));

async function ouvrirLaPalette(page) {
    await page.locator('#model-btn-signes').click();
    await expect(page.locator(PALETTE)).toBeVisible();
}
async function choisirCollection(page, nom) {
    await page.locator('#tableau-signes-collection').selectOption({ label: nom });
}
async function ouvrirLAtelier(page) {
    await page.locator('#model-btn-tableaux').click();
    await page.locator('#model-menu-atelier').click();
    await expect(page.locator(BANDE)).toBeVisible();
    await expect.poll(async () => (await ouvert(page)).id).toBe('atelier');
}
async function poserPiece(page, sorte) {
    const avant = (await signes(page)).length;
    const b = page.locator(BANDE + ' [data-param="' + sorte + '"]');
    if (!(await b.isVisible())) await page.locator('#model-atelier-ligne').click();
    await b.click();
    await expect.poll(async () => (await signes(page)).length).toBe(avant + 1);
}
/** Prend tout ce qui est sur la surface, par un cadre de sélection tiré autour. */
async function toutPrendre(page) {
    await choisir(page, 'selection');
    const b = await page.evaluate(() => {
        const m = window.modelisation.tableauOuvert().moteur;
        return window.TableauBlancContenu.boiteCommune(m.contenu().objets, m.mesurer ? undefined : undefined);
    });
    await glisser(page, [b[0] - 40, b[1] - 40], [b[2] + 40, b[3] + 40]);
}
async function garderComme(page, sorte, nom, categorie) {
    await page.locator('#model-atelier-garder-' + sorte).click();
    await expect(page.locator('#overlay-garder-signe')).toBeVisible();
    await page.locator('#garder-signe-nom').fill(nom);
    if (categorie) await page.locator('#garder-signe-categorie').selectOption({ label: categorie });
    await page.locator('#garder-signe-confirmer').click();
    await expect(page.locator('#overlay-garder-signe')).toHaveCount(0);
}
async function ouvrirLesReglages(page) {
    await page.locator('#tableau-signes-regler').click();
    await expect(page.locator(REGLAGES)).toBeVisible();
}
async function saisir(page, texte) {
    await expect(page.locator('#ui-dialogue-saisie')).toBeVisible();
    await page.locator('#ui-dialogue-saisie').fill(texte);
    await page.locator('#overlay-ui-dialogue .btn-principal, #overlay-ui-dialogue .btn-confirmer').first().click();
    await expect(page.locator('#overlay-ui-dialogue')).toHaveCount(0);
}
async function capture(page, nom) {
    if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, nom + '.png') });
}

test.describe('Tableau blanc, lot E2-a · la palette de signes', () => {
    test('⭐ fermée à l\'ouverture ; « Signes » la montre ; cinq collections ; toucher un signe le pose, pris ; Annuler le retire', async ({ page }) => {
        const e = erreurs(page);
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        await expect(page.locator(PALETTE)).toHaveCount(0);
        await expect(page.locator('#model-btn-signes')).toHaveAttribute('aria-pressed', 'false');
        await ouvrirLaPalette(page);
        await expect(page.locator('#model-btn-signes')).toHaveAttribute('aria-pressed', 'true');
        expect(await page.locator('#tableau-signes-collection option').allTextContents()).toEqual(['Cinéma', 'Chimie', 'Physique', 'Génie mécanique', 'Biologie']);
        expect(await tetes(page)).toEqual(['Plateau', 'Décor', 'Éclairage', 'Repères', 'Mes signes', 'Schémas']);
        await capture(page, 'e2a-palette-cinema-1180');

        await caseDe(page, 'Caméra').click();
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        const pose = (await signes(page))[0];
        expect(pose.nom).toBe('Caméra');
        expect(await selection(page)).toEqual([pose.id]);
        // Au centre de ce qui est affiché.
        const milieu = await page.evaluate(() => { const m = window.modelisation.tableauOuvert().moteur, v = m.vue(), r = document.querySelector('#model-tableau-scene').getBoundingClientRect(); return [v.x + r.width / v.z / 2, v.y + r.height / v.z / 2]; });
        const b = await boiteDe(page, pose.id);
        expect(Math.abs((b[0] + b[2]) / 2 - milieu[0])).toBeLessThan(2);
        expect(Math.abs((b[1] + b[3]) / 2 - milieu[1])).toBeLessThan(2);
        // L'image d'un signe se décode avant d'être peinte : on attend le dessin, pas la pose.
        await expect.poll(() => peint(page, 'images')).toBeGreaterThan(200);

        await choisirCollection(page, 'Chimie');
        expect(await tetes(page)).toContain('Mes signes');
        expect(await tetes(page)).toContain('Schémas');
        expect(await tetes(page)).not.toContain('Plateau');
        await page.locator(PALETTE + ' .tableau-signe').first().click();
        await expect.poll(async () => (await signes(page)).length).toBe(2);
        await page.locator('#travaux-btn-undo').first().click();
        await expect.poll(async () => (await signes(page)).length).toBe(1);

        await page.locator('#tableau-signes-fermer').click();
        await expect(page.locator(PALETTE)).toHaveCount(0);
        await expect(page.locator('#model-btn-signes')).toHaveAttribute('aria-pressed', 'false');
        expect(e).toEqual([]);
    });

    test('⭐ la collection choisie et une catégorie repliée tiennent d\'un tableau à l\'autre ; la palette, elle, se referme', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        await ouvrirLaPalette(page);
        await choisirCollection(page, 'Physique');
        const premiere = (await tetes(page))[0];
        await page.locator(PALETTE + ' .tableau-signes-tete').first().click();
        await expect(page.locator(PALETTE + ' .tableau-signes-tete').first()).toHaveAttribute('aria-expanded', 'false');
        await expect(page.locator(PALETTE + ' .tableau-signes-categorie').first().locator('.tableau-signe')).toHaveCount(0);
        await nouveauTableau(page);
        await expect(page.locator(PALETTE)).toHaveCount(0);
        await ouvrirLaPalette(page);
        await expect(page.locator('#tableau-signes-collection')).toHaveValue('physique');
        expect((await tetes(page))[0]).toBe(premiere);
        await expect(page.locator(PALETTE + ' .tableau-signes-tete').first()).toHaveAttribute('aria-expanded', 'false');
        // Rien de cela n'est dans le codex : c'est un souvenir de l'appareil.
        expect(await clesDesSignes(page)).toEqual([]);
    });

    test('⭐ à droite par défaut, à gauche selon la préférence ; à 820 px elle tient dans le tableau ; « Optimiser l\'espace » la laisse', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        await ouvrirLaPalette(page);
        const zone = await page.locator('#model-zone-canvas').boundingBox();
        let p = await page.locator(PALETTE).boundingBox();
        expect(p.x + p.width / 2).toBeGreaterThan(zone.x + zone.width / 2);
        await page.locator('#tableau-signes-fermer').click();

        await page.evaluate(() => { localStorage.removeItem('palette-geometrie-tableau-palette-signes'); Object.keys(localStorage).filter((k) => k.indexOf('tableau-palette-signes') !== -1).forEach((k) => localStorage.removeItem(k)); window.definirPreference('cotePalettes', 'gauche'); });
        await ouvrirLaPalette(page);
        p = await page.locator(PALETTE).boundingBox();
        expect(p.x + p.width / 2).toBeLessThan(zone.x + zone.width / 2);
        await page.locator('#tableau-signes-fermer').click();
        await page.evaluate(() => { Object.keys(localStorage).filter((k) => k.indexOf('tableau-palette-signes') !== -1).forEach((k) => localStorage.removeItem(k)); window.definirPreference('cotePalettes', 'droite'); });

        await page.setViewportSize({ width: 820, height: 1180 });
        await ouvrirLaPalette(page);
        const z = await page.locator('#model-zone-canvas').boundingBox();
        p = await page.locator(PALETTE).boundingBox();
        expect(p.x).toBeGreaterThanOrEqual(z.x - 1);
        expect(p.x + p.width).toBeLessThanOrEqual(z.x + z.width + 1);
        await capture(page, 'e2a-palette-cinema-820');

        await page.locator('#model-btn-optimiser').click();
        await expect(page.locator(PALETTE)).toBeVisible();
        await caseDe(page, 'Table').click();
        await expect.poll(async () => (await signes(page)).length).toBe(1);
    });

    test('⭐ dans un trimestre clos : la palette s\'ouvre, mais rien ne se pose', async ({ page }) => {
        await demarrer(page, Object.assign({}, ESPACE, { e2026_tableauxBlancs: [{ id: 'TB_CLOS', nom: 'Un tableau clos', fond: 'vierge', groupeCoursId: 'GC_ETE', dateCreation: '2026-07-01T10:00:00Z', dateModification: '2026-07-01T10:00:00Z' }], e2026_tableauBlanc_TB_CLOS: { version: 1, objets: [] } }));
        await activer(page, 'e2026');
        await ouvrirLOutil(page);
        await page.evaluate(() => window.modelisation.ouvrirTableau('TB_CLOS'));
        await expect.poll(async () => { const o = await ouvert(page); return o && o.id; }).toBe('TB_CLOS');
        await ouvrirLaPalette(page);
        await caseDe(page, 'Caméra').click();
        await expect(page.locator(PALETTE)).toBeVisible();
        expect((await objets(page)).length).toBe(0);
    });
});

test.describe('Tableau blanc, lot E2-a · l\'atelier de signes', () => {
    test('⭐ une surface à part : la bande, la palette ouverte, « + Média » absent ; rien n\'est écrit dans le trimestre ; on revient au tableau d\'où l\'on vient', async ({ page }) => {
        const e = erreurs(page);
        await demarrer(page);
        await ouvrirLOutil(page);
        const tableau = await nouveauTableau(page);
        await attendreEnregistre(page);
        const avant = await cles(page);
        await ouvrirLAtelier(page);
        await expect(page.locator(PALETTE)).toBeVisible();
        await expect(page.locator('#model-btn-image')).toBeHidden();
        await expect(page.locator('#model-nom-tableau')).toHaveText('Atelier de signes');
        expect(await page.locator(BANDE + ' > button, ' + BANDE + ' #model-atelier-ligne').allTextContents()).toEqual(
            ['Rectangle', 'Ovale', 'Triangle', 'Angle', 'Faisceau', 'Ligne \u25BE', 'Grouper', 'Dégrouper', '+ Étape', 'Supprimer l’étape', 'Cacher à cette étape', 'Garder comme signe…', 'Garder comme schéma…', 'Quitter l’atelier']);
        for (const b of ['grouper', 'degrouper', 'garder-signe', 'garder-schema']) await expect(page.locator('#model-atelier-' + b)).toBeDisabled();

        await poserPiece(page, 'rect');
        await poserPiece(page, 'fleche');
        await attendreEnregistre(page);
        const apres = await cles(page);
        // (`_codex_appareil_…` : la vue du tableau quitté, un souvenir de l'appareil, hors du codex.)
        expect(Object.keys(apres).filter((k) => !(k in avant) && !/^_codex_appareil_/.test(k))).toEqual(['signesAtelier']);
        Object.keys(avant).forEach((k) => expect(apres[k], k).toBe(avant[k]));
        expect(JSON.parse(apres.signesAtelier).objets.map((o) => o.nom)).toEqual(['Rectangle', 'Flèche']);
        await capture(page, 'e2a-atelier-1180');

        await page.locator('#model-atelier-quitter').click();
        await expect(page.locator(BANDE)).toHaveCount(0);
        await expect.poll(async () => { const o = await ouvert(page); return o && o.id; }).toBe(tableau);
        expect((await objets(page)).length).toBe(0);
        await expect(page.locator('#model-btn-image')).toBeVisible();
        await expect(page.locator(PALETTE)).toHaveCount(0);

        // La surface a gardé ce qu'on y a laissé, même après rechargement.
        await recharger(page);
        await ouvrirLOutil(page);
        await ouvrirLAtelier(page);
        expect((await signes(page)).map((o) => o.nom)).toEqual(['Rectangle', 'Flèche']);
        expect(e).toEqual([]);
    });

    test('⭐ « Grouper » fait un signe de ce qui est pris, « Dégrouper » le défait, Annuler remet ; un trait du stylo entre dans le signe', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        await ouvrirLAtelier(page);
        await page.locator('#tableau-signes-fermer').click();
        await poserPiece(page, 'rect');
        await poserPiece(page, 'ellipse');
        const deux = await signes(page);
        await toutPrendre(page);
        expect((await selection(page)).length).toBe(2);
        await expect(page.locator('#model-atelier-grouper')).toBeEnabled();
        await page.locator('#model-atelier-grouper').click();
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        let groupe = (await signes(page))[0];
        expect(groupe.pieces.map((p) => p.t)).toEqual(['rect', 'ellipse']);
        expect(await selection(page)).toEqual([groupe.id]);
        // Le dessin n'a pas bougé : la boîte du groupe couvre celles des deux pièces de départ.
        const b = await boiteDe(page, groupe.id);
        const b1 = await page.evaluate((o) => window.TableauBlancSignes.boite(o), deux[0]);
        expect(Math.abs(b[0] - b1[0])).toBeLessThan(1);
        expect(Math.abs(b[1] - b1[1])).toBeLessThan(1);

        await expect(page.locator('#model-atelier-degrouper')).toBeEnabled();
        await page.locator('#model-atelier-degrouper').click();
        await expect.poll(async () => (await signes(page)).length).toBe(2);
        expect((await signes(page)).map((o) => o.nom)).toEqual(['Rectangle', 'Ovale']);
        expect((await selection(page)).length).toBe(2);
        await page.locator('#travaux-btn-undo').first().click();
        await expect.poll(async () => (await signes(page)).length).toBe(1);

        // Un trait du stylo, tracé à côté, puis groupé avec le reste.
        await choisir(page, 'stylo');
        groupe = (await signes(page))[0];
        const bg = await boiteDe(page, groupe.id);
        await glisser(page, [bg[0], bg[3] + 60], [bg[2], bg[3] + 90]);
        await expect.poll(async () => (await objets(page)).filter((o) => o.k === 'trait').length).toBe(1);
        await toutPrendre(page);
        expect((await selection(page)).length).toBe(2);
        await page.locator('#model-atelier-grouper').click();
        await expect.poll(async () => (await objets(page)).length).toBe(1);
        const tout = (await signes(page))[0];
        expect(tout.pieces.map((p) => p.t)).toEqual(['groupe', 'trait']);
        expect(tout.pieces[1].p.length).toBeGreaterThanOrEqual(4);
        expect(await page.evaluate((o) => window.TableauBlancSignes.refus(o), tout)).toBeFalsy();
    });

    test('⭐ « Garder comme signe » : nom exigé, annuler ne change rien ; gardé, il paraît dans la palette, se pose sur un tableau avec le même dessin et tient après rechargement', async ({ page }) => {
        const e = erreurs(page);
        await demarrer(page);
        await ouvrirLOutil(page);
        const tableau = await nouveauTableau(page);
        await ouvrirLAtelier(page);
        await poserPiece(page, 'rect');
        await poserPiece(page, 'tri');
        await toutPrendre(page);
        await expect(page.locator('#model-atelier-garder-signe')).toBeEnabled();

        // Annuler : la surface garde ses deux pièces, rien n'est écrit.
        await page.locator('#model-atelier-garder-signe').click();
        await page.locator('#overlay-garder-signe .btn-neutre').click();
        await expect(page.locator('#overlay-garder-signe')).toHaveCount(0);
        expect((await signes(page)).length).toBe(2);
        expect(await signesGardes(page)).toEqual([]);

        // Sans nom : refusé, la fenêtre reste.
        await page.locator('#model-atelier-garder-signe').click();
        await page.locator('#garder-signe-nom').fill('   ');
        await page.locator('#garder-signe-confirmer').click();
        await expect(page.locator('#overlay-garder-signe .ui-dialogue-refus')).toBeVisible();
        await page.locator('#garder-signe-nom').fill('Maison');
        await capture(page, 'e2a-garder-comme-signe');
        await page.locator('#garder-signe-confirmer').click();
        await expect(page.locator('#overlay-garder-signe')).toHaveCount(0);

        const gardes = await signesGardes(page);
        expect(gardes.map((f) => [f.nom, f.categorie, !!f.schema, f.signe.pieces.length, /^SG_/.test(f.id)])).toEqual([['Maison', 'CT_mes', false, 2, true]]);
        expect((await signes(page)).length).toBe(1);   // sur la surface, les deux pièces sont maintenant le signe
        await expect(caseDe(page, 'Maison')).toHaveCount(1);
        await choisirCollection(page, 'Biologie');
        await expect(caseDe(page, 'Maison')).toHaveCount(1);   // « Mes signes » paraît dans toutes les collections

        await page.locator('#model-atelier-quitter').click();
        await expect.poll(async () => { const o = await ouvert(page); return o && o.id; }).toBe(tableau);
        await ouvrirLaPalette(page);
        await caseDe(page, 'Maison').click();
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        const pose = (await signes(page))[0];
        expect(sansIds(pose).pieces).toEqual(sansIds(gardes[0].signe).pieces);
        expect(pose.id).not.toBe(gardes[0].id);
        await attendreEnregistre(page);

        await recharger(page);
        await ouvrirLOutil(page);
        await expect.poll(async () => { const o = await ouvert(page); return o && o.id; }).toBe(tableau);
        expect(sansIds((await signes(page))[0]).pieces).toEqual(sansIds(gardes[0].signe).pieces);
        await ouvrirLaPalette(page);
        await expect(caseDe(page, 'Maison')).toHaveCount(1);
        expect(e).toEqual([]);
    });

    test('⭐ « Garder comme schéma » : rangé aux schémas, posé d\'un bloc, « Déverrouiller » en libère les signes', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const tableau = await nouveauTableau(page);
        await ouvrirLAtelier(page);
        await poserPiece(page, 'ellipse');
        await poserPiece(page, 'courbe');
        await toutPrendre(page);
        await garderComme(page, 'schema', 'Orbite');
        const fiche = (await signesGardes(page))[0];
        expect([fiche.nom, fiche.categorie, fiche.schema, fiche.signe.bloc]).toEqual(['Orbite', 'CT_schemas', true, 1]);
        await expect(page.locator(PALETTE + ' [data-categorie="CT_schemas"] .tableau-signe--schema .tableau-signe-nom', { hasText: /^Orbite$/ })).toHaveCount(1);

        await page.locator('#model-atelier-quitter').click();
        await expect.poll(async () => { const o = await ouvert(page); return o && o.id; }).toBe(tableau);
        await ouvrirLaPalette(page);
        await caseDe(page, 'Orbite').click();
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        await expect(page.locator('#model-btn-deverrouiller')).toBeVisible();
        await page.locator('#model-btn-deverrouiller').click();
        await expect.poll(async () => (await signes(page)).map((o) => o.nom)).toEqual(['Ovale', 'Ligne courbe']);
    });

    test('⭐ en démo : l\'atelier s\'ouvre et on y dessine, mais rien n\'est gardé, ni signe ni surface', async ({ page }) => {
        await demarrer(page);
        await page.evaluate(async () => { await window.activerModeDemo(); });
        await expect.poll(() => page.evaluate(() => window.modelisation && window.TableauBlancCollections.estEnDemo())).toBeTruthy();
        await preparer(page);
        await ouvrirLOutil(page);
        await ouvrirLAtelier(page);
        await poserPiece(page, 'rect');
        await toutPrendre(page);
        await page.locator('#model-atelier-garder-signe').click();
        await expect(page.locator('#overlay-garder-signe')).toHaveCount(0);
        await expect(page.locator('.notification, .toast, [role="status"], [role="alert"]').filter({ hasText: 'En démonstration, l’atelier ne garde rien' }).first()).toBeVisible();
        await page.locator('#model-atelier-quitter').click();
        await expect(page.locator(BANDE)).toHaveCount(0);
        await page.evaluate(() => db.flush());
        expect(await clesDesSignes(page)).toEqual([]);
    });
});

test.describe('Tableau blanc, lot E2-a · la fenêtre « Signes et catégories »', () => {
    const FICHES = [
        { id: 'SG_a', nom: 'Bécher', categorie: 'CT_labo', signe: { id: 'SG_a', k: 'signe', nom: 'Bécher', x: 0, y: 0, a: 0, s: 1, m: 1, pieces: [{ id: 'a1', t: 'rect', w: 40, h: 60, c: '#cfe0f5' }] }, dateCreation: '2026-12-01T10:00:00Z' },
        { id: 'SG_b', nom: 'Pipette', categorie: 'CT_labo', signe: { id: 'SG_b', k: 'signe', nom: 'Pipette', x: 0, y: 0, a: 0, s: 1, m: 1, pieces: [{ id: 'b1', t: 'ligne', p: [-30, 0, 30, 0], c: '#1d1d1f', e: 3 }] }, dateCreation: '2026-12-02T10:00:00Z' }
    ];
    const REGLES = { version: 1, collections: [], categories: [{ id: 'CT_labo', nom: 'Laboratoire', collection: 'chimie' }], cachees: [], retires: [] };
    const ESPACE_RANGE = Object.assign({}, ESPACE, { signesTableauBlanc: FICHES, signesReglages: REGLES });
    const bloc = (page, id) => page.locator(REGLAGES + ' .signes-categorie[data-categorie="' + id + '"]');
    const rangee = (page, id) => page.locator(REGLAGES + ' .signes-rangee[data-signe="' + id + '"]');
    const geste = (lieu, nom) => lieu.locator('[data-geste="' + nom + '"]');

    async function ouvrirSurLaChimie(page) {
        await demarrer(page, ESPACE_RANGE);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        await ouvrirLaPalette(page);
        await choisirCollection(page, 'Chimie');
        await ouvrirLesReglages(page);
        await expect(page.locator('#signes-fenetre-collection')).toHaveValue('chimie');
    }

    test('⭐ elle s\'ouvre sur la collection de la palette ; une catégorie fournie se cache et se remontre ; un signe fourni se retire et se remet', async ({ page }) => {
        const e = erreurs(page);
        await ouvrirSurLaChimie(page);
        await capture(page, 'e2a-signes-et-categories');
        const fournie = page.locator(REGLAGES + ' .signes-categorie').first();
        const idCategorie = await fournie.getAttribute('data-categorie');
        const nomCategorie = await fournie.locator('.signes-categorie-nom').textContent();
        await expect(fournie.locator('.signes-marque')).toHaveText('Fournie par Luciole');
        await expect(geste(fournie, 'renommerCategorie')).toHaveCount(0);
        await expect(geste(fournie, 'supprimerCategorie')).toHaveCount(0);

        await geste(fournie, 'montrerCategorie').uncheck();
        await expect.poll(async () => (await reglages(page)).cachees).toEqual([idCategorie]);
        expect(await tetes(page)).not.toContain(nomCategorie);
        await geste(bloc(page, idCategorie), 'montrerCategorie').check();
        await expect.poll(async () => (await reglages(page)).cachees).toEqual([]);
        expect(await tetes(page)).toContain(nomCategorie);

        const premier = bloc(page, idCategorie).locator('.signes-rangee').first();
        const idSigne = await premier.getAttribute('data-signe');
        const nomSigne = await premier.locator('.signes-rangee-nom').textContent();
        const combien = await page.locator(PALETTE + ' [data-categorie="' + idCategorie + '"] .tableau-signe').count();
        await geste(premier, 'retirerSigne').click();
        await expect.poll(async () => (await reglages(page)).retires).toEqual([idSigne]);
        await expect(page.locator(PALETTE + ' [data-categorie="' + idCategorie + '"] .tableau-signe')).toHaveCount(combien - 1);
        const retires = page.locator(REGLAGES + ' .signes-retires');
        await expect(retires.locator('.signes-rangee-nom')).toHaveText([nomSigne]);
        await geste(retires, 'remettreSigne').click();
        await expect.poll(async () => (await reglages(page)).retires).toEqual([]);
        await expect(page.locator(REGLAGES + ' .signes-retires')).toHaveCount(0);
        await expect(page.locator(PALETTE + ' [data-categorie="' + idCategorie + '"] .tableau-signe')).toHaveCount(combien);
        // Les signes fournis ne sont écrits nulle part : la liste des signes à soi n'a pas bougé.
        expect((await signesGardes(page)).map((f) => f.id)).toEqual(['SG_a', 'SG_b']);

        await page.locator('#signes-fenetre-fermer').click();
        await expect(page.locator(REGLAGES)).toHaveCount(0);
        expect(e).toEqual([]);
    });

    test('⭐ ses catégories et ses signes : créer, nommer, ordonner, ranger ; supprimer une catégorie ne perd aucun signe ; supprimer un signe est confirmé', async ({ page }) => {
        await ouvrirSurLaChimie(page);
        // Créer une catégorie dans la collection affichée, puis la renommer.
        await geste(page.locator(REGLAGES), 'creerCategorie').click();
        await saisir(page, 'Verrerie');
        await expect.poll(async () => (await reglages(page)).categories.map((c) => [c.nom, c.collection])).toEqual([['Laboratoire', 'chimie'], ['Verrerie', 'chimie']]);
        const idVerrerie = (await reglages(page)).categories[1].id;
        await geste(bloc(page, idVerrerie), 'renommerCategorie').click();
        await saisir(page, 'Verres');
        await expect(bloc(page, idVerrerie).locator('.signes-categorie-nom')).toHaveText('Verres');

        // Ordonner : « Verres » monte devant « Laboratoire », dans la fenêtre et dans la palette.
        await geste(bloc(page, idVerrerie), 'deplacerCategorie').first().click();
        await expect.poll(async () => (await reglages(page)).categories.map((c) => c.nom)).toEqual(['Verres', 'Laboratoire']);
        const noms = await tetes(page);
        expect(noms.indexOf('Verres')).toBeLessThan(noms.indexOf('Laboratoire'));

        // Un signe : renommé, descendu, rangé ailleurs.
        await geste(rangee(page, 'SG_a'), 'renommerSigne').click();
        await saisir(page, 'Bécher gradué');
        await expect.poll(async () => (await signesGardes(page)).map((f) => [f.nom, f.signe.nom])).toEqual([['Bécher gradué', 'Bécher gradué'], ['Pipette', 'Pipette']]);
        await geste(rangee(page, 'SG_a'), 'deplacerSigne').nth(1).click();
        await expect.poll(async () => (await signesGardes(page)).map((f) => f.id)).toEqual(['SG_b', 'SG_a']);
        await geste(rangee(page, 'SG_b'), 'rangerSigne').selectOption({ label: 'Verres' });
        await expect.poll(async () => (await signesGardes(page)).map((f) => [f.id, f.categorie])).toEqual([['SG_b', idVerrerie], ['SG_a', 'CT_labo']]);
        await expect(bloc(page, idVerrerie).locator('.signes-rangee')).toHaveCount(1);

        // « Paraît dans » : partout. La catégorie se voit alors dans une autre collection.
        await geste(bloc(page, 'CT_labo'), 'placerCategorie').selectOption({ label: 'Dans toutes les collections' });
        await expect.poll(async () => (await reglages(page)).categories.filter((c) => c.id === 'CT_labo')[0].collection).toBeNull();

        // Supprimer la catégorie : confirmé, et son signe passe à « Mes signes ».
        await geste(bloc(page, idVerrerie), 'supprimerCategorie').click();
        await expect(page.locator('#overlay-ui-dialogue')).toContainText('Ses signes ne sont pas perdus');
        await page.locator('#overlay-ui-dialogue .modal-actions button').last().click();
        await expect.poll(async () => (await reglages(page)).categories.map((c) => c.nom)).toEqual(['Laboratoire']);
        expect((await signesGardes(page)).map((f) => f.id)).toEqual(['SG_b', 'SG_a']);
        await expect(bloc(page, 'CT_mes').locator('.signes-rangee[data-signe="SG_b"]')).toHaveCount(1);
        await expect(page.locator(PALETTE + ' [data-categorie="CT_mes"] .tableau-signe')).toHaveCount(1);

        // Supprimer un signe : annulé, il reste ; confirmé, il part.
        await geste(rangee(page, 'SG_b'), 'supprimerSigne').click();
        await expect(page.locator('#overlay-ui-dialogue')).toContainText('Pipette');
        await page.locator('#overlay-ui-dialogue .modal-actions button').first().click();
        await expect(page.locator('#overlay-ui-dialogue')).toHaveCount(0);
        expect((await signesGardes(page)).length).toBe(2);
        await geste(rangee(page, 'SG_b'), 'supprimerSigne').click();
        await page.locator('#overlay-ui-dialogue .modal-actions button').last().click();
        await expect.poll(async () => (await signesGardes(page)).map((f) => f.id)).toEqual(['SG_a']);
    });

    test('⭐ une collection à soi : créée, elle entre au menu de la palette avec « Mes signes » et « Schémas » ; supprimée, ses catégories paraissent partout', async ({ page }) => {
        await ouvrirSurLaChimie(page);
        await geste(page.locator(REGLAGES), 'creerCollection').click();
        await saisir(page, 'Mon cours');
        await expect.poll(async () => (await reglages(page)).collections.map((c) => c.nom)).toEqual(['Mon cours']);
        const idCollection = (await reglages(page)).collections[0].id;
        await expect(page.locator('#signes-fenetre-collection')).toHaveValue(idCollection);
        expect(await page.locator(REGLAGES + ' .signes-categorie-nom').allTextContents()).toEqual(['Mes signes', 'Schémas']);
        expect(await page.locator('#tableau-signes-collection option').allTextContents()).toContain('Mon cours');

        await geste(page.locator(REGLAGES), 'creerCategorie').click();
        await saisir(page, 'Semaine 1');
        await expect.poll(async () => (await reglages(page)).categories.map((c) => [c.nom, c.collection])).toContainEqual(['Semaine 1', idCollection]);
        await geste(page.locator(REGLAGES + ' .signes-collections'), 'supprimerCollection').click();
        await expect(page.locator('#overlay-ui-dialogue')).toContainText('ne sont pas perdus');
        await page.locator('#overlay-ui-dialogue .modal-actions button').last().click();
        await expect.poll(async () => (await reglages(page)).collections).toEqual([]);
        expect((await reglages(page)).categories.filter((c) => c.nom === 'Semaine 1')[0].collection).toBeNull();
        expect(await page.locator('#tableau-signes-collection option').allTextContents()).not.toContain('Mon cours');
    });
});
