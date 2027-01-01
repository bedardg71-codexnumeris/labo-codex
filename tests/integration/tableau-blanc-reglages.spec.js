// Tableau blanc, lot E2-b (31 déc. 2026) — RÉGLER, ACCROCHER, ALIGNER, sur la vraie page et la vraie base.
//
// Jugé ici, à la souris :
//   1. les poignées de réglage d'un signe pris : ouvrir un faisceau, étirer une table, pivoter une tête ; Annuler ;
//      une ligne posée seule se prend par ses bouts ;
//   2. l'atelier : « Angle » et « Faisceau », le menu « Poignée » ; une pièce marquée s'étire une fois dans un signe ;
//   3. accrocher : le support visé pendant le geste, l'objet qui suit (déplacé, tourné, retourné, dupliqué), un seul
//      geste à annuler, tirer ailleurs décroche, « Décrocher », un bout de ligne ; le tout tient après rechargement ;
//   4. l'aimant : il aligne, il montre son trait, l'accrochage l'emporte, il s'éteint et l'appareil s'en souvient ;
//   5. un support qu'on étire ne déplace pas ce qu'il porte.
//
// DOSSIER_CAPTURES=<dossier> : enregistre les poignées, l'accrochage visé et le trait de l'aimant.
// PAS jugé ici : Safari, l'iPad, le doigt, le Pencil. Break-tests : dits au rapport du lot (§ preuves).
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


const BANDE = '#model-atelier-bande';
const selection = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.selection().map((o) => o.id));
const objet = async (page, id) => (await objets(page)).filter((o) => o.id === id)[0];
const enMain = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.gesteEnMain());
const annuler = (page) => page.locator('#travaux-btn-undo').first().click();
const proche = (a, b, tolerance = 1.5) => a.every((v, i) => Math.abs(v - b[i]) <= tolerance);

async function capture(page, nom) {
    if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, nom + '.png') });
}
/** À 820 px de large (iPad debout), l'élément se voit en entier dans la fenêtre. */
async function tientA820(page, selecteur) {
    const r = await page.locator(selecteur).boundingBox();
    expect(r, selecteur).not.toBeNull();
    expect(r.x, selecteur).toBeGreaterThanOrEqual(0);
    expect(r.x + r.width, selecteur).toBeLessThanOrEqual(820);
}
async function ouvrirLAtelier(page) {
    await page.locator('#model-btn-tableaux').click();
    await page.locator('#model-menu-atelier').click();
    await expect(page.locator(BANDE)).toBeVisible();
    await expect.poll(async () => (await ouvert(page)).id).toBe('atelier');
}
/** Pose des signes aux places dites (leur milieu), d'un geste chacun ; rend leurs ids. Rien n'est pris ensuite. */
async function poser(page, liste) {
    const ids = await page.evaluate((liste) => {
        const m = window.modelisation.tableauOuvert().moteur, S = window.TableauBlancSignes;
        return liste.map((s) => m.poserSignes([s])[0].id);
    }, liste);
    // Chacun est glissé de là où le moteur l'a posé (le milieu de la fenêtre) à sa place : c'est la page qui le déplace.
    await page.evaluate(() => window.travauxOutils.setOutilActif('selection'));
    return ids;
}
const signe = (nom, x, y, pieces, plus) => Object.assign({ id: 's', k: 'signe', nom, x, y, a: 0, s: 1, m: 1, pieces }, plus);
const TABLE = (x, y) => signe('Table', x, y, [{ id: 's.1', t: 'rect', w: 200, h: 120, c: '#7a4146', pg: 'etirer' }]);
const PION = (x, y) => signe('Pion', x, y, [{ id: 's.1', t: 'ellipse', w: 30, h: 30, c: '#cfe0f5' }]);
const CAMERA = (x, y) => signe('Caméra', x, y, [{ id: 's.1', t: 'rect', w: 40, h: 30, c: '#888888' }, { id: 's.2', t: 'faisceau', x: 20, y: 0, o: 20, l: 160, c: '#1d1d1f' }]);
const PERSONNAGE = (x, y) => signe('Personnage', x, y, [{ id: 's.1', t: 'corps' }, { id: 's.2', t: 'tete', x: 4, y: 0 }]);
const LIGNE = (x, y) => signe('Ligne', x, y, [{ id: 's.1', t: 'ligne', p: [-70, 0, 70, 0], c: '#1d1d1f', e: 2.5 }]);

/** Ouvre un tableau vide et y met des signes, chacun à sa place exacte, écrits par le moteur comme un tableau rouvert. */
async function tableauAvec(page, liste) {
    await demarrer(page);
    await ouvrirLOutil(page);
    await nouveauTableau(page);
    const ids = await poser(page, liste);
    // `poserSignes` centre ce qu'il pose : chaque signe est remis où le banc le veut, par le geste de déplacement.
    for (let i = 0; i < ids.length; i++) {
        const m = await milieu(page, ids[i]);
        if (Math.abs(m[0] - liste[i].x) > 0.5 || Math.abs(m[1] - liste[i].y) > 0.5) await amener(page, ids[i], liste[i].x, liste[i].y);
    }
    await cliquer(page, 20, 20);
    expect(await selection(page)).toEqual([]);
    return ids;
}
const milieu = (page, id) => page.evaluate((id) => {
    const o = window.modelisation.tableauOuvert().moteur.contenu().objets.filter((x) => x.id === id)[0];
    return window.TableauBlancSignes.centre(o);
}, id);
/** Met le milieu du signe au point dit, sans aimant ni accrochage : par le contenu, comme un tableau rouvert. */
async function amener(page, id, x, y) {
    await page.evaluate(({ id, x, y }) => {
        const m = window.modelisation.tableauOuvert().moteur, S = window.TableauBlancSignes;
        const liste = m.contenu().objets, i = liste.findIndex((o) => o.id === id), c = S.centre(liste[i]);
        liste[i] = S.transforme(liste[i], (u, v) => [u + x - c[0], v + y - c[1]]);
        m.retailler();
    }, { id, x, y });
}
const poigneesDe = (page, id) => page.evaluate((id) => {
    const o = window.modelisation.tableauOuvert().moteur.contenu().objets.filter((x) => x.id === id)[0];
    return window.TableauBlancReglages.poignees(o);
}, id);
async function prendre(page, id) {
    const m = await milieu(page, id);
    await cliquer(page, m[0], m[1]);
    await expect.poll(() => selection(page)).toEqual([id]);
}
/** Appuie en `de`, glisse jusqu'à `vers` et S'ARRÊTE là, le bouton enfoncé. */
async function tenirJusqua(page, de, vers) {
    const a = await aLEcran(page, de[0], de[1]), b = await aLEcran(page, vers[0], vers[1]);
    await page.mouse.move(a[0], a[1]);
    await page.mouse.down();
    await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 4 });
    await page.mouse.move(b[0], b[1], { steps: 4 });
}

test.describe('Tableau blanc, lot E2-b · les poignées de réglage', () => {
    test('⭐ un faisceau s\'ouvre par sa poignée ; Annuler le referme ; le signe n\'a pas bougé', async ({ page }) => {
        const e = erreurs(page);
        const [camera] = await tableauAvec(page, [CAMERA(300, 300)]);
        await prendre(page, camera);
        const avant = await objet(page, camera);
        const [p] = await poigneesDe(page, camera);
        expect(p.regle).toBe('ouvrir');
        await capture(page, 'e2b-poignees-camera');
        await glisser(page, [p.x, p.y], [avant.x + 20 + 100, avant.y - 100]);
        const apres = await objet(page, camera);
        expect(apres.pieces[1].o).toBeGreaterThan(40);
        expect(apres.pieces[1].o).toBeLessThan(50);
        expect([apres.x, apres.y]).toEqual([avant.x, avant.y]);
        expect(await selection(page)).toEqual([camera]);
        await annuler(page);
        expect((await objet(page, camera)).pieces[1].o).toBe(20);
        // iPad debout : « Retourner » et « Aimant » tiennent dans la fenêtre.
        await page.setViewportSize({ width: 820, height: 1180 });
        await prendre(page, camera);
        await tientA820(page, '#model-btn-retourner');
        await tientA820(page, '#model-btn-aimant');
        await capture(page, 'e2b-tableau-820');
        expect(e).toEqual([]);
    });

    test('⭐ une table s\'étire par un bout : l\'autre bout ne bouge pas ; une tête pivote, les épaules restent', async ({ page }) => {
        const [table, personnage] = await tableauAvec(page, [TABLE(300, 300), PERSONNAGE(600, 300)]);
        await prendre(page, table);
        const [droite, gauche] = await poigneesDe(page, table);
        await glisser(page, [droite.x, droite.y], [droite.x + 80, droite.y]);
        const etiree = await objet(page, table);
        expect(etiree.pieces[0].w).toBeGreaterThan(275);
        expect(etiree.pieces[0].w).toBeLessThan(285);
        const [, gaucheApres] = await poigneesDe(page, table);
        expect(proche([gaucheApres.x, gaucheApres.y], [gauche.x, gauche.y], 0.3)).toBe(true);

        await prendre(page, personnage);
        const [pivot] = await poigneesDe(page, personnage);
        expect(pivot.regle).toBe('pivoter');
        const h = await objet(page, personnage);
        await glisser(page, [pivot.x, pivot.y], [h.x + 4, h.y + 120]);
        const tourne = await objet(page, personnage);
        expect(tourne.pieces[1].a).toBe(90);
        expect(tourne.pieces[0]).toEqual(h.pieces[0]);
        expect(tourne.a).toBe(0);
    });

    test('⭐ une ligne posée seule se prend par ses deux bouts et se courbe par son milieu', async ({ page }) => {
        const [ligne] = await tableauAvec(page, [LIGNE(300, 300)]);
        await prendre(page, ligne);
        const P = await poigneesDe(page, ligne);
        expect(P.map((p) => p.quoi)).toEqual(['b0', 'b1', 'mi']);
        await glisser(page, [P[1].x, P[1].y], [P[1].x + 50, P[1].y + 90]);
        let l = await objet(page, ligne);
        expect(proche(l.pieces[0].p, [-70, 0, 120, 90], 2)).toBe(true);
        const mi = (await poigneesDe(page, ligne))[2];
        await glisser(page, [mi.x, mi.y], [mi.x + 30, mi.y - 40]);
        l = await objet(page, ligne);
        expect(l.pieces[0].p.length).toBe(6);
        await annuler(page);
        await annuler(page);
        expect((await objet(page, ligne)).pieces[0].p).toEqual([-70, 0, 70, 0]);
        // Ni coins ni poignée ronde : là où elle serait, au-dessus de son milieu, on ne la tourne pas.
        await cliquer(page, 20, 20);
        await prendre(page, ligne);
        const z = (await page.evaluate(() => window.modelisation.tableauOuvert().moteur.vue())).z;
        const coins = await page.evaluate((id) => {
            const o = window.modelisation.tableauOuvert().moteur.contenu().objets.filter((x) => x.id === id)[0];
            return window.TableauBlancSignes.coins(o);
        }, ligne);
        const haut = Math.min(...coins.map((c) => c[1])) - 26 / z;
        await glisser(page, [300, haut], [380, haut + 60]);
        expect((await objet(page, ligne)).a).toBe(0);
    });

    test('⭐ dans l\'atelier : « Angle » et « Faisceau » se posent ; « Poignée » marque la pièce prise ; groupée, elle s\'étire', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        await ouvrirLAtelier(page);
        await page.locator('#tableau-signes-fermer').click();
        await expect(page.locator('#model-atelier-poignee')).toBeDisabled();
        for (const sorte of ['angle', 'faisceau']) {
            await page.locator(BANDE + ' [data-param="' + sorte + '"]').click();
            // Une sorte qui s'ouvre : rien à choisir.
            await expect(page.locator('#model-atelier-poignee-nom')).toHaveText('Poignée\u00a0: Ouvrir');
            await expect(page.locator('#model-atelier-poignee')).toBeDisabled();
        }
        expect((await signes(page)).map((o) => o.pieces[0].t)).toEqual(['angle', 'faisceau']);
        await page.locator(BANDE + ' [data-param="rect"]').click();
        await expect(page.locator('#model-atelier-poignee-nom')).toHaveText('Poignée\u00a0: Aucune');
        await page.locator('#model-atelier-poignee').click();
        expect(await page.locator('#model-atelier-poignee-dropdown .actions-item').allTextContents()).toEqual(['Aucune', 'Pivoter', 'Étirer']);
        await page.locator('#model-atelier-poignee-dropdown [data-param="etirer"]').click();
        await expect(page.locator('#model-atelier-poignee-nom')).toHaveText('Poignée\u00a0: Étirer');
        const rect = (await signes(page))[2];
        expect(rect.pieces[0].pg).toBe('etirer');
        expect((await poigneesDe(page, rect.id)).map((p) => p.quoi)).toEqual(['w+', 'w-']);
        await capture(page, 'e2b-atelier-poignee');
        await page.setViewportSize({ width: 820, height: 1180 });
        await tientA820(page, '#model-atelier-poignee');
        await capture(page, 'e2b-atelier-820');
        await page.setViewportSize({ width: 1180, height: 820 });
        // « Aucune » l'efface ; Annuler la remet.
        await page.locator('#model-atelier-poignee').click();
        await page.locator('#model-atelier-poignee-dropdown [data-param="aucune"]').click();
        expect((await signes(page))[2].pieces[0].pg).toBeUndefined();
        await annuler(page);
        expect((await signes(page))[2].pieces[0].pg).toBe('etirer');
    });
});

test.describe('Tableau blanc, lot E2-b · accrocher', () => {
    test('⭐ déposé sur un plus grand, un signe s\'y accroche : le support est visé pendant le geste, puis l\'objet le suit ; un seul Annuler remet les deux', async ({ page }) => {
        const e = erreurs(page);
        const [table, pion] = await tableauAvec(page, [TABLE(300, 300), PION(600, 300)]);
        await prendre(page, pion);
        await tenirJusqua(page, [600, 300], [340, 320]);
        expect((await enMain(page)).visee).toEqual([table]);
        await capture(page, 'e2b-accrochage-vise');
        await page.mouse.up();
        const accroche = await objet(page, pion);
        expect(accroche.acc).toBe(table);
        expect(proche(accroche.ap, [40, 20, 0, 1])).toBe(true);
        await expect(page.locator('#model-btn-decrocher')).toBeVisible();

        // La table déplacée : le pion suit, dans le même geste.
        await cliquer(page, 20, 20);
        await prendre(page, table);
        await tenirJusqua(page, [220, 260], [320, 460]);
        expect((await enMain(page)).suivent).toBe(1);
        await page.mouse.up();
        const m = await milieu(page, table);
        expect(proche(m, [400, 500], 7)).toBe(true);   // l'aimant a pu la poser à six pixels près
        expect(proche(await milieu(page, pion), [m[0] + 40, m[1] + 20])).toBe(true);
        await annuler(page);
        expect(proche(await milieu(page, table), [300, 300])).toBe(true);
        expect(proche(await milieu(page, pion), [340, 320])).toBe(true);
        expect(e).toEqual([]);
    });

    test('⭐ la table tournée par sa poignée, puis retournée : le pion reste à la même place SUR elle', async ({ page }) => {
        const [table, pion] = await tableauAvec(page, [TABLE(300, 300), PION(600, 300)]);
        await prendre(page, pion);
        await glisser(page, [600, 300], [340, 320]);
        await cliquer(page, 20, 20);
        await prendre(page, table);
        // La poignée ronde, au-dessus du cadre : un quart de tour.
        const b = await boiteDe(page, table);
        const z = (await page.evaluate(() => window.modelisation.tableauOuvert().moteur.vue())).z;
        await glisser(page, [300, b[1] - 26 / z], [300 + 150, 300]);
        expect((await objet(page, table)).a).toBe(90);
        expect(proche(await milieu(page, pion), [280, 340])).toBe(true);
        expect((await objet(page, pion)).a).toBe(90);

        await expect(page.locator('#model-btn-retourner')).toBeVisible();
        await page.locator('#model-btn-retourner').click();
        expect((await objet(page, table)).m).toBe(-1);
        expect((await objet(page, pion)).m).toBe(-1);
        expect(proche(await milieu(page, pion), [280, 260])).toBe(true);
        await annuler(page);
        expect((await objet(page, table)).m).toBe(1);
        expect(proche(await milieu(page, pion), [280, 340])).toBe(true);
    });

    test('⭐ tiré ailleurs, le pion se décroche ; remis, « Décrocher » le libère sans le déplacer', async ({ page }) => {
        const [table, pion] = await tableauAvec(page, [TABLE(300, 300), PION(600, 300)]);
        await prendre(page, pion);
        await glisser(page, [600, 300], [340, 320]);
        expect((await objet(page, pion)).acc).toBe(table);
        await glisser(page, [340, 320], [640, 520]);
        const libre = await objet(page, pion);
        expect([libre.acc, libre.ap]).toEqual([undefined, undefined]);
        await expect(page.locator('#model-btn-decrocher')).toBeHidden();

        await glisser(page, await milieu(page, pion), [340, 320]);
        expect((await objet(page, pion)).acc).toBe(table);
        await page.locator('#model-btn-decrocher').click();
        expect((await objet(page, pion)).acc).toBeUndefined();
        expect(proche(await milieu(page, pion), [340, 320])).toBe(true);
        // Décroché, il ne suit plus.
        await cliquer(page, 20, 20);
        await glisser(page, [220, 260], [220, 460]);
        expect(proche(await milieu(page, pion), [340, 320])).toBe(true);
    });

    test('⭐ un bout de ligne déposé sur la table la suit ; l\'autre bout reste où il est ; le tout tient après rechargement', async ({ page }) => {
        const [table, ligne] = await tableauAvec(page, [TABLE(300, 300), LIGNE(600, 500)]);
        await prendre(page, ligne);
        const P = await poigneesDe(page, ligne);
        await tenirJusqua(page, [P[0].x, P[0].y], [330, 310]);
        expect((await enMain(page)).visee).toEqual([table]);
        await page.mouse.up();
        const l = await objet(page, ligne);
        expect([l.ac1, l.ac2]).toEqual([table, undefined]);
        const libre = (await poigneesDe(page, ligne))[1];

        await attendreEnregistre(page);
        await recharger(page);
        await ouvrirLOutil(page);
        await expect.poll(async () => { const o = await ouvert(page); return o ? (await objets(page)).length : 0; }).toBe(2);
        await choisir(page, 'selection');
        await prendre(page, table);
        await glisser(page, [220, 260], [220, 110]);
        const m = await milieu(page, table);
        const [b0, b1] = await poigneesDe(page, ligne);
        expect(proche([b0.x, b0.y], [m[0] + 30, m[1] + 10])).toBe(true);
        expect(proche([b1.x, b1.y], [libre.x, libre.y], 0.3)).toBe(true);
    });

    test('⭐ dupliquer la table et son pion : la copie du pion suit la copie de la table, pas l\'original', async ({ page }) => {
        const [table, pion] = await tableauAvec(page, [TABLE(300, 300), PION(600, 300)]);
        await prendre(page, pion);
        await glisser(page, [600, 300], [340, 320]);
        await glisser(page, [150, 200], [450, 400]);   // un cadre autour des deux
        expect((await selection(page)).sort()).toEqual([table, pion].sort());
        // Déplacés ensemble, le pion reste accroché à la table, à la même place sur elle.
        await glisser(page, [250, 270], [300, 330]);
        expect((await objet(page, pion)).acc).toBe(table);
        expect((await objet(page, pion)).ap.slice(0, 2)).toEqual([40, 20]);
        await page.locator('#travaux-btn-dupliquer').first().click();
        const tous = await signes(page);
        expect(tous.length).toBe(4);
        const copieTable = tous.filter((o) => o.nom === 'Table' && o.id !== table)[0];
        const copiePion = tous.filter((o) => o.nom === 'Pion' && o.id !== pion)[0];
        expect(copiePion.acc).toBe(copieTable.id);
        expect((await objet(page, pion)).acc).toBe(table);
    });

    test('⭐ étirer la table ne déplace pas ce qu\'elle porte, et le pion garde ensuite sa place sur elle', async ({ page }) => {
        const [table, pion] = await tableauAvec(page, [TABLE(300, 300), PION(600, 300)]);
        await prendre(page, pion);
        await glisser(page, [600, 300], [340, 320]);
        await cliquer(page, 20, 20);
        await prendre(page, table);
        const [droite] = await poigneesDe(page, table);
        // Pendant le geste déjà, le pion ne bouge pas.
        await tenirJusqua(page, [droite.x, droite.y], [droite.x + 100, droite.y]);
        expect(await enMain(page)).toMatchObject({ suivent: 1, deplaces: 0 });
        await page.mouse.up();
        expect((await objet(page, table)).pieces[0].w).toBeGreaterThan(290);
        expect(proche(await milieu(page, pion), [340, 320], 0.3)).toBe(true);
        // Un seul Annuler remet la table ET la pose du pion sur elle.
        const pose = (await objet(page, pion)).ap;
        expect(pose[0]).toBeLessThan(0);   // la table s'est allongée vers la droite : son milieu a dépassé le pion
        await annuler(page);
        expect((await objet(page, pion)).ap[0]).toBe(40);
        expect((await objet(page, table)).pieces[0].w).toBe(200);
    });
});

test.describe('Tableau blanc, lot E2-b · l\'aimant', () => {
    const CARRE = (nom, x, y) => signe(nom, x, y, [{ id: 's.1', t: 'rect', w: 100, h: 100, c: '#cfe0f5', eb: 0 }]);

    test('⭐ à quatre pixels de l\'alignement, l\'objet se pose sur l\'axe du voisin et un trait le montre ; « Aimant » éteint, il reste sous le doigt ; l\'appareil s\'en souvient', async ({ page }) => {
        const e = erreurs(page);
        const [fixe, mobile] = await tableauAvec(page, [CARRE('Fixe', 300, 200), CARRE('Mobile', 700, 500)]);
        await expect(page.locator('#model-btn-aimant')).toHaveAttribute('aria-pressed', 'true');
        await prendre(page, mobile);
        // Son milieu à 304 : à quatre pixels de celui du voisin (300). Deux carrés égaux : bords et milieux sont à
        // égalité, le milieu passe d'abord.
        await tenirJusqua(page, [700, 500], [304, 430]);
        const tenu = await enMain(page);
        expect(tenu.guides.length).toBe(1);
        expect(tenu.guides[0]).toMatchObject({ k: 0, v: 300, a: 150, b: 480 });
        await capture(page, 'e2b-aimant-trait');
        await page.mouse.up();
        expect(proche(await milieu(page, mobile), [300, 430], 0.2)).toBe(true);
        expect((await objet(page, mobile)).acc).toBeUndefined();

        await page.locator('#model-btn-aimant').click();
        await expect(page.locator('#model-btn-aimant')).toHaveAttribute('aria-pressed', 'false');
        await glisser(page, [300, 430], [704, 500]);
        await tenirJusqua(page, [704, 500], [304, 430]);
        expect((await enMain(page)).guides).toEqual([]);
        await page.mouse.up();
        expect(proche(await milieu(page, mobile), [304, 430], 0.2)).toBe(true);

        await attendreEnregistre(page);
        await recharger(page);
        await ouvrirLOutil(page);
        await expect(page.locator('#model-btn-aimant')).toHaveAttribute('aria-pressed', 'false');
        expect(fixe).toBeTruthy();
        expect(e).toEqual([]);
    });

    test('⭐ l\'accrochage l\'emporte : au-dessus d\'un support, l\'objet reste sous le doigt, sans trait d\'aimant', async ({ page }) => {
        const [table, pion] = await tableauAvec(page, [TABLE(300, 300), PION(600, 300)]);
        await prendre(page, pion);
        // Son milieu à trois pixels de celui de la table : l'aimant le centrerait, mais la table est visée.
        await tenirJusqua(page, [600, 300], [303, 297]);
        const tenu = await enMain(page);
        expect(tenu.visee).toEqual([table]);
        expect(tenu.guides).toEqual([]);
        // Pile sur le milieu de la table : toujours aucun trait, puisque c'est elle qui est visée.
        const pile = await aLEcran(page, 300, 300);
        await page.mouse.move(pile[0], pile[1], { steps: 2 });
        expect(await enMain(page)).toMatchObject({ visee: [table], guides: [] });
        const retour = await aLEcran(page, 303, 297);
        await page.mouse.move(retour[0], retour[1], { steps: 2 });
        await page.mouse.up();
        expect(proche(await milieu(page, pion), [303, 297], 0.3)).toBe(true);
        expect((await objet(page, pion)).acc).toBe(table);
    });

    test('⭐ un trait du stylo n\'attire pas et n\'est pas attiré', async ({ page }) => {
        const [mobile] = await tableauAvec(page, [CARRE('Mobile', 700, 500)]);
        await choisir(page, 'stylo');
        await glisser(page, [250, 100], [250, 300]);
        await expect.poll(async () => (await objets(page)).filter((o) => o.k === 'trait').length).toBe(1);
        await choisir(page, 'selection');
        await prendre(page, mobile);
        await tenirJusqua(page, [700, 500], [304, 430]);
        expect((await enMain(page)).guides).toEqual([]);
        await page.mouse.up();
        expect(proche(await milieu(page, mobile), [304, 430], 0.2)).toBe(true);
    });
});
