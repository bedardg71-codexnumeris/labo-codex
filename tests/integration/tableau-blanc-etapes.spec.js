// Tableau blanc, lot E2-c (31 déc. 2026) — LES ÉTAPES D'UN SCHÉMA, sur la vraie page et la vraie base.
//
// Jugé ici, à la souris :
//   1. dans l'atelier : « + Étape », la barre des étapes, ce qu'on déplace à une étape ne change pas l'autre ;
//      Annuler ; la surface tient après rechargement ; « Supprimer l'étape » ;
//   2. le glissement entre deux étapes : il se voit, un enregistrement ne l'interrompt pas, il finit seul ; rien ne
//      glisse quand le système demande moins de mouvement ;
//   3. « Cacher à cette étape » et le menu « Absents » ;
//   4. « Garder comme schéma » emporte les étapes : posé sur un tableau, on le joue, son cadre ne bouge pas, il tient
//      après rechargement, « Déverrouiller » fige l'étape montrée ; « Garder comme signe » ne garde que ce qu'on voit ;
//   5. dans un trimestre clos, le schéma reste à son étape ; à 820 px, la barre tient.
//
// DOSSIER_CAPTURES=<dossier> : enregistre la bande de l'atelier, la barre des étapes et un glissement à mi-chemin.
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
async function saisir(page, texte) {
    await expect(page.locator('#ui-dialogue-saisie')).toBeVisible();
    await page.locator('#ui-dialogue-saisie').fill(texte);
    await page.locator('#overlay-ui-dialogue .btn-principal, #overlay-ui-dialogue .btn-confirmer').first().click();
    await expect(page.locator('#overlay-ui-dialogue')).toHaveCount(0);
}
async function capture(page, nom) {
    if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, nom + '.png') });
}

const BARRE = '#model-tableau-etapes';
const NOM = '#model-etapes-nom';
const etapes = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.etapes());
const signeNomme = async (page, nom) => (await signes(page)).filter((o) => o.nom === nom)[0];
const milieu = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
/** Attend la fin du glissement en cours, s'il y en a un. */
const repos = (page) => expect.poll(async () => (await etapes(page)).glisse).toBe(false);
/** Y a-t-il de la peinture sous ce point du tableau, sur une couche ou l'autre (le fond mis à part) ? */
const peintAuPoint = async (page, x, y) => {
    const p = await aLEcran(page, x, y);
    return page.evaluate(([px, py]) => Array.from(document.querySelectorAll('#model-tableau-scene canvas')).some((c) => {
        if (c.classList.contains('tableau-couche-fond')) return false;
        const r = c.getBoundingClientRect(), k = c.width / r.width;
        return c.getContext('2d').getImageData(Math.round((px - r.left) * k), Math.round((py - r.top) * k), 1, 1).data[3] > 0;
    }), p);
};
/** Y a-t-il de la peinture à moins de `r` pixels d'écran de ce point du tableau (le fond mis à part) ? */
const peintAutour = async (page, x, y, r) => {
    const p = await aLEcran(page, x, y);
    return page.evaluate(([px, py, r]) => Array.from(document.querySelectorAll('#model-tableau-scene canvas')).some((c) => {
        if (c.classList.contains('tableau-couche-fond')) return false;
        const b = c.getBoundingClientRect(), k = c.width / b.width;
        const d = c.getContext('2d').getImageData(Math.round((px - r - b.left) * k), Math.round((py - r - b.top) * k), Math.round(2 * r * k), Math.round(2 * r * k)).data;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return true;
        return false;
    }), [p[0], p[1], r]);
};
/** Déplace le signe nommé de (dx, dy), à la souris. */
async function deplacer(page, nom, dx, dy) {
    await choisir(page, 'selection');
    const s = await signeNomme(page, nom), c = milieu(await boiteDe(page, s.id));
    await glisser(page, c, [c[0] + dx, c[1] + dy]);
    await expect.poll(async () => Math.round((await signeNomme(page, nom)).x - s.x)).toBe(dx);
}
async function etape(page, sens) {
    await page.locator('#model-btn-etape-' + sens).click();
    await repos(page);
}
/** L'atelier ouvert, un rectangle et un ovale posés, puis une deuxième étape où le rectangle est 300 plus à droite. */
async function deuxEtapes(page) {
    await demarrer(page);
    await ouvrirLOutil(page);
    const tableau = await nouveauTableau(page);
    await ouvrirLAtelier(page);
    await poserPiece(page, 'rect');
    await poserPiece(page, 'ellipse');
    await deplacer(page, 'Ovale', 0, 160);
    await page.locator('#model-atelier-etape-plus').click();
    await expect(page.locator(NOM)).toHaveText('Étape 2 de 2');
    await deplacer(page, 'Rectangle', 300, 0);
    return tableau;
}

test.describe('Tableau blanc, lot E2-c · les étapes dans l\'atelier', () => {
    test('⭐ sans étapes, ni barre ni « Supprimer » ; « + Étape » en fait deux ; ce qu\'on déplace à la deuxième ne change pas la première', async ({ page }) => {
        const e = erreurs(page);
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        await expect(page.locator(BARRE)).toBeHidden();
        await ouvrirLAtelier(page);
        await expect(page.locator(BARRE)).toBeHidden();
        await expect(page.locator('#model-atelier-etape-plus')).toHaveText('+ Étape');
        for (const b of ['etape-moins', 'cacher', 'absents-menu']) await expect(page.locator('#model-atelier-' + b)).toBeHidden();

        // Sans signe, pas d'étape : on le dit.
        await page.locator('#model-atelier-etape-plus').click();
        expect(await etapes(page)).toMatchObject({ surface: null });
        await expect(page.locator(BARRE)).toBeHidden();

        await poserPiece(page, 'rect');
        const depart = (await signeNomme(page, 'Rectangle')).x;
        await page.locator('#model-atelier-etape-plus').click();
        await expect(page.locator(BARRE)).toBeVisible();
        await expect(page.locator(NOM)).toHaveText('Étape 2 de 2');
        await expect(page.locator('#model-btn-etape-suiv')).toBeDisabled();
        await expect(page.locator('#model-btn-etape-prec')).toBeEnabled();
        await expect(page.locator('#model-atelier-etape-moins')).toBeVisible();
        await capture(page, 'e2c-atelier-etapes-1180');

        await deplacer(page, 'Rectangle', 300, 0);
        await etape(page, 'prec');
        await expect(page.locator(NOM)).toHaveText('Étape 1 de 2');
        expect((await signeNomme(page, 'Rectangle')).x).toBe(depart);
        await expect(page.locator('#model-btn-etape-prec')).toBeDisabled();
        await etape(page, 'suiv');
        expect((await signeNomme(page, 'Rectangle')).x).toBe(depart + 300);
        expect(e).toEqual([]);
    });

    test('⭐ changer d\'étape est un geste : Annuler y revient ; la surface et ses étapes tiennent après rechargement', async ({ page }) => {
        await deuxEtapes(page);
        const droite = (await signeNomme(page, 'Rectangle')).x;
        // L'horloge du glissement est arrêtée : Annuler arrive pendant que le signe glisse encore.
        await page.evaluate(() => {
            const vraie = performance.now.bind(performance), depart = vraie();
            window.__vraieHorloge = vraie;
            performance.now = () => depart;
            document.getElementById('model-btn-etape-prec').click();
        });
        await expect(page.locator(NOM)).toHaveText('Étape 1 de 2');
        expect((await etapes(page)).glisse).toBe(true);
        await page.locator('#travaux-btn-undo').first().click();
        await expect(page.locator(NOM)).toHaveText('Étape 2 de 2');
        expect((await signeNomme(page, 'Rectangle')).x).toBe(droite);
        expect((await etapes(page)).glisse).toBe(false);   // Annuler ne laisse rien glisser
        await page.evaluate(() => { performance.now = window.__vraieHorloge; });

        await etape(page, 'prec');
        await attendreEnregistre(page);
        await recharger(page);
        await ouvrirLOutil(page);
        await ouvrirLAtelier(page);
        await expect(page.locator(NOM)).toHaveText('Étape 1 de 2');
        expect((await signeNomme(page, 'Rectangle')).x).toBe(droite - 300);
        await etape(page, 'suiv');
        expect((await signeNomme(page, 'Rectangle')).x).toBe(droite);
    });

    test('⭐ « Supprimer l\'étape » : à une seule, la barre s\'en va et la surface n\'en garde aucune trace', async ({ page }) => {
        await deuxEtapes(page);
        const droite = (await signeNomme(page, 'Rectangle')).x;
        await page.locator('#model-atelier-etape-plus').click();
        await expect(page.locator(NOM)).toHaveText('Étape 3 de 3');
        await page.locator('#model-atelier-etape-moins').click();
        await expect(page.locator(NOM)).toHaveText('Étape 2 de 2');
        await etape(page, 'prec');
        await page.locator('#model-atelier-etape-moins').click();
        await expect(page.locator(BARRE)).toBeHidden();
        await expect(page.locator('#model-atelier-etape-moins')).toBeHidden();
        expect((await signeNomme(page, 'Rectangle')).x).toBe(droite);
        expect(JSON.stringify(await objets(page))).not.toMatch(/"ne"|"se"|"cache"/);
        // Annuler rend l'étape supprimée.
        await page.locator('#travaux-btn-undo').first().click();
        await expect(page.locator(NOM)).toHaveText('Étape 1 de 2');
        expect((await signeNomme(page, 'Rectangle')).x).toBe(droite - 300);
    });

    test('⭐ « Cacher à cette étape » : le signe n\'y est plus, ni peint ni prenable ; « Absents » le ramène ; aux autres étapes il est là', async ({ page }) => {
        await deuxEtapes(page);
        await expect(page.locator('#model-atelier-cacher')).toBeVisible();
        await choisir(page, 'selection');
        const ovale = await signeNomme(page, 'Ovale'), c = milieu(await boiteDe(page, ovale.id));
        await cliquer(page, c[0], c[1]);
        await expect.poll(async () => await selection(page)).toEqual([ovale.id]);
        await expect(page.locator('#model-atelier-cacher')).toBeEnabled();
        expect(await peintAuPoint(page, c[0], c[1])).toBe(true);
        await page.locator('#model-atelier-cacher').click();
        await expect(page.locator('#model-atelier-absents-nom')).toHaveText('Absents\u00a0: 1');
        expect(await selection(page)).toEqual([]);
        await expect.poll(async () => await peintAuPoint(page, c[0], c[1])).toBe(false);
        await cliquer(page, c[0], c[1]);
        expect(await selection(page)).toEqual([]);
        await expect(page.locator('#model-atelier-cacher')).toBeDisabled();
        // Un cadre tiré autour de tout ne prend que ce qui est là.
        const rectangle = await signeNomme(page, 'Rectangle');
        await glisser(page, [c[0] - 300, c[1] - 300], [rectangle.x + 200, c[1] + 120]);
        await expect.poll(async () => await selection(page)).toEqual([rectangle.id]);
        await cliquer(page, c[0] - 200, rectangle.y);
        await expect.poll(async () => await selection(page)).toEqual([]);

        // À la première étape, il est là, et personne n'est absent.
        await etape(page, 'prec');
        await expect(page.locator('#model-atelier-absents-menu')).toBeHidden();
        expect(await peintAuPoint(page, c[0], c[1])).toBe(true);
        await etape(page, 'suiv');
        await expect(page.locator('#model-atelier-absents-nom')).toHaveText('Absents\u00a0: 1');

        await page.locator('#model-atelier-absents').click();
        await page.locator('#model-atelier-absents-dropdown .actions-item', { hasText: /^Ovale$/ }).click();
        await expect(page.locator('#model-atelier-absents-menu')).toBeHidden();
        await expect.poll(async () => await selection(page)).toEqual([ovale.id]);
        expect(await peintAuPoint(page, c[0], c[1])).toBe(true);
    });
});

test.describe('Tableau blanc, lot E2-c · le glissement', () => {
    test('⭐ d\'une étape à l\'autre, le signe glisse : à mi-chemin il est entre les deux ; un enregistrement ne l\'interrompt pas ; il finit seul', async ({ page }) => {
        await deuxEtapes(page);
        const s = await signeNomme(page, 'Rectangle'), [cx, cy] = milieu(await boiteDe(page, s.id));
        // L'horloge du glissement est tenue à mi-chemin, le temps de regarder.
        await page.evaluate(() => {
            const vraie = performance.now.bind(performance), depart = vraie();
            window.__vraieHorloge = vraie;
            performance.now = () => depart;
            document.getElementById('model-btn-etape-prec').click();
            performance.now = () => depart + 350;
        });
        expect((await etapes(page)).glisse).toBe(true);
        expect((await signeNomme(page, 'Rectangle')).x).toBe(s.x - 300);   // la base dit déjà l'étape d'arrivée
        await expect.poll(async () => await peintAuPoint(page, cx - 150, cy)).toBe(true);
        expect(await peintAuPoint(page, cx, cy)).toBe(false);
        expect(await peintAuPoint(page, cx - 300, cy)).toBe(false);
        // Le rectangle est pris : son cadre l'attend à l'arrivée, il n'y est pas tracé d'avance.
        expect(await peintAutour(page, cx - 360, cy - 40, 10)).toBe(false);
        await capture(page, 'e2c-glissement-mi-chemin');

        await page.evaluate(() => window.modelisation.enregistrerTableau());
        await attendreEnregistre(page);
        expect((await etapes(page)).glisse).toBe(true);
        expect(await peintAuPoint(page, cx - 150, cy)).toBe(true);

        await page.evaluate(() => { performance.now = window.__vraieHorloge; });
        await repos(page);
        await expect.poll(async () => await peintAuPoint(page, cx - 300, cy)).toBe(true);
        expect(await peintAuPoint(page, cx - 150, cy)).toBe(false);
        expect(await peintAutour(page, cx - 360, cy - 40, 10)).toBe(true);

        // Un geste commencé pendant un glissement le finit sur-le-champ : on ne dessine pas sur une image en mouvement.
        await page.evaluate(() => {
            const depart = window.__vraieHorloge();
            performance.now = () => depart;
            document.getElementById('model-btn-etape-suiv').click();
            performance.now = () => depart + 350;
        });
        expect((await etapes(page)).glisse).toBe(true);
        await choisir(page, 'selection');
        await cliquer(page, cx - 150, cy - 120);
        expect((await etapes(page)).glisse).toBe(false);
        await page.evaluate(() => { performance.now = window.__vraieHorloge; });
        await expect.poll(async () => await peintAuPoint(page, cx, cy)).toBe(true);
    });

    test('⭐ quand le système demande moins de mouvement, rien ne glisse : l\'étape change d\'un coup', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await deuxEtapes(page);
        const s = await signeNomme(page, 'Rectangle'), [cx, cy] = milieu(await boiteDe(page, s.id));
        const glisse = await page.evaluate(() => {
            document.getElementById('model-btn-etape-prec').click();
            return window.modelisation.tableauOuvert().moteur.etapes().glisse;
        });
        expect(glisse).toBe(false);
        await expect.poll(async () => await peintAuPoint(page, cx - 300, cy)).toBe(true);
        expect(await peintAuPoint(page, cx, cy)).toBe(false);
    });
});

test.describe('Tableau blanc, lot E2-c · un schéma à étapes sur un tableau', () => {
    async function garderEtPoser(page) {
        const tableau = await deuxEtapes(page);
        await toutPrendre(page);
        await garderComme(page, 'schema', 'Trajet');
        await page.locator('#model-atelier-quitter').click();
        await expect.poll(async () => { const o = await ouvert(page); return o && o.id; }).toBe(tableau);
        await expect(page.locator(BARRE)).toBeHidden();
        await ouvrirLaPalette(page);
        await caseDe(page, 'Trajet').click();
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        return tableau;
    }

    test('⭐ « Garder comme schéma » emporte les étapes ; posé, on le joue de la barre ; son cadre ne bouge pas ; il tient après rechargement', async ({ page }) => {
        const e = erreurs(page);
        await garderEtPoser(page);
        const fiche = (await signesGardes(page))[0];
        expect([fiche.signe.bloc, fiche.signe.etapes, fiche.signe.et]).toEqual([1, 2, 1]);
        expect(JSON.stringify(fiche.signe)).not.toMatch(/"se"/);

        await expect(page.locator(BARRE)).toBeVisible();
        await expect(page.locator(NOM)).toHaveText('Étape 2 de 2 \u00b7 Trajet');
        await capture(page, 'e2c-schema-joue-1180');
        const pose = (await signes(page))[0], cadre = await boiteDe(page, pose.id);
        const rect = (s) => s.pieces.filter((p) => p.nom === 'Rectangle')[0];
        const x2 = rect(pose).x;
        await etape(page, 'prec');
        await expect(page.locator(NOM)).toHaveText('Étape 1 de 2 \u00b7 Trajet');
        const avant = (await signes(page))[0];
        expect(Math.round(x2 - rect(avant).x)).toBe(300);
        expect(await boiteDe(page, avant.id)).toEqual(cadre);
        expect([avant.x, avant.y]).toEqual([pose.x, pose.y]);

        // Sans rien de pris, la barre joue encore le schéma du tableau.
        await choisir(page, 'selection');
        await cliquer(page, cadre[0] - 150, cadre[1] + 10);
        await expect.poll(async () => (await selection(page)).length).toBe(0);
        await expect(page.locator(BARRE)).toBeVisible();

        await attendreEnregistre(page);
        await recharger(page);
        await ouvrirLOutil(page);
        await expect(page.locator(NOM)).toHaveText('Étape 1 de 2 \u00b7 Trajet');
        await etape(page, 'suiv');
        expect(Math.round(rect((await signes(page))[0]).x)).toBe(Math.round(x2));
        await page.locator('#travaux-btn-undo').first().click();
        await expect(page.locator(NOM)).toHaveText('Étape 1 de 2 \u00b7 Trajet');
        expect(e).toEqual([]);
    });

    test('⭐ les exemples fournis : le travelling du cinéma et la formation de l\'eau se jouent en trois étapes', async ({ page }) => {
        const e = erreurs(page);
        await demarrer(page);
        await ouvrirLOutil(page);
        for (const [id, nom, fichier] of [['TX_cinema', 'Travelling en trois étapes', 'travelling'], ['TX_chimie', 'Formation de l\'eau en trois étapes', 'eau']]) {
            await utiliser(page, id);
            const s = await signeNomme(page, nom);
            await choisir(page, 'selection');
            const piece = s.pieces.filter((p) => !p.cache && p.t !== 'ligne')[0];
            // Le bas d'un grand tableau passe sous l'écran : on descend la page avant de toucher le schéma.
            await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
            await cliquer(page, s.x + piece.x, s.y + piece.y);
            await expect.poll(async () => await selection(page)).toEqual([s.id]);
            await expect(page.locator(NOM)).toHaveText('Étape 1 de 3 \u00b7 ' + nom);
            for (const j of [1, 2, 3]) {
                await capture(page, 'e2c-exemple-' + fichier + '-' + j);
                if (j < 3) await etape(page, 'suiv');
            }
            await expect(page.locator(NOM)).toHaveText('Étape 3 de 3 \u00b7 ' + nom);
            await expect(page.locator('#model-btn-etape-suiv')).toBeDisabled();
            expect((await signeNomme(page, nom)).et).toBe(2);
        }
        expect(e).toEqual([]);
    });

    test('⭐ l\'image exportée montre l\'étape affichée, même si on l\'exporte pendant un glissement', async ({ page }) => {
        await garderEtPoser(page);
        const s = (await signes(page))[0], r = s.pieces.filter((p) => p.nom === 'Rectangle')[0];
        const vue = { x: s.x - 600, y: s.y - 450, z: 1 }, ici = [s.x + r.x - vue.x, s.y + r.y - vue.y];
        // Le même dessin que l'export en image et en PDF (js/tableau-blanc-rendu.js) : y a-t-il de la couleur à ces points ?
        const rendu = (points) => page.evaluate(async ([points, vue]) => {
            const m = window.modelisation.tableauOuvert().moteur;
            const c = await window.TableauBlancRendu.enCanevas({ contenu: m.contenu(), fond: 'vierge', lireImage: async () => null, largeur: 1200, hauteur: 900, ratio: 1, vue });
            const ctx = c.getContext('2d');
            return points.map(([x, y]) => { const d = ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data; return d[0] < 250 || d[1] < 250 || d[2] < 250; });
        }, [points, vue]);
        const points = [[ici[0], ici[1]], [ici[0] - 150, ici[1]], [ici[0] - 300, ici[1]]];
        expect(await rendu(points)).toEqual([true, false, false]);   // étape 2 : le rectangle à droite
        await page.evaluate(() => {
            const vraie = performance.now.bind(performance), depart = vraie();
            window.__vraieHorloge = vraie;
            performance.now = () => depart;
            document.getElementById('model-btn-etape-prec').click();
            performance.now = () => depart + 350;
        });
        expect((await etapes(page)).glisse).toBe(true);
        expect(await rendu(points)).toEqual([false, false, true]);   // étape 1, pas le milieu du chemin
        await page.evaluate(() => { performance.now = window.__vraieHorloge; });
        await repos(page);
    });

    test('⭐ « Déverrouiller » fige l\'étape montrée : les signes libérés sont là où on les voyait, et la barre s\'en va', async ({ page }) => {
        await garderEtPoser(page);
        await etape(page, 'prec');
        const s = (await signes(page))[0], r = s.pieces.filter((p) => p.nom === 'Rectangle')[0];
        await choisir(page, 'selection');
        const c = milieu(await boiteDe(page, s.id));
        await cliquer(page, s.x + r.x, s.y + r.y);
        await expect.poll(async () => await selection(page)).toEqual([s.id]);
        await page.locator('#model-btn-deverrouiller').click();
        await expect.poll(async () => (await signes(page)).map((o) => o.nom).sort()).toEqual(['Ovale', 'Rectangle']);
        const libre = await signeNomme(page, 'Rectangle');
        expect([Math.round(libre.x), Math.round(libre.y)]).toEqual([Math.round(s.x + r.x), Math.round(s.y + r.y)]);
        expect(JSON.stringify(await objets(page))).not.toMatch(/"ne"|"etapes"/);
        await expect(page.locator(BARRE)).toBeHidden();
        expect(c.length).toBe(2);
    });

    test('⭐ « Garder comme signe » ne garde que l\'étape qu\'on voit ; la surface garde les siennes', async ({ page }) => {
        await deuxEtapes(page);
        await toutPrendre(page);
        await garderComme(page, 'signe', 'Un instant');
        const fiche = (await signesGardes(page))[0];
        expect(JSON.stringify(fiche.signe)).not.toMatch(/"ne"|"se"|"etapes"|"cache"/);
        // La surface n'a pas changé : ses deux signes, ses deux étapes, et le rectangle revient à sa place d'avant.
        await expect(page.locator(NOM)).toHaveText('Étape 2 de 2');
        expect((await signes(page)).map((o) => o.nom)).toEqual(['Rectangle', 'Ovale']);
        const droite = (await signeNomme(page, 'Rectangle')).x;
        await etape(page, 'prec');
        expect((await signeNomme(page, 'Rectangle')).x).toBe(droite - 300);
    });

    test('⭐ dans un trimestre clos, le schéma reste à son étape : les deux flèches sont éteintes', async ({ page }) => {
        await garderEtPoser(page);
        await etape(page, 'prec');
        await attendreEnregistre(page);
        await page.evaluate(async () => {
            db.setSync('trimestres', (db.getSync('trimestres', []) || []).map((t) => (t.id === 'h2027' ? Object.assign({}, t, { archive: true, dateFin: '2026-12-01' }) : t)));
            await db.flush();
        });
        await recharger(page);
        await ouvrirLOutil(page);
        await expect(page.locator(NOM)).toHaveText('Étape 1 de 2 \u00b7 Trajet');
        await expect(page.locator('#model-btn-etape-suiv')).toBeDisabled();
        await expect(page.locator('#model-btn-etape-prec')).toBeDisabled();
        const fait = await page.evaluate(() => window.modelisation.tableauOuvert().moteur.jouerLeSchema(1));
        expect(fait).toBe(false);
        expect((await signes(page))[0].et).toBe(0);
    });

    test('à 820 px de large, la barre des étapes tient dans l\'écran, sur le tableau comme dans l\'atelier', async ({ page }) => {
        await page.setViewportSize({ width: 820, height: 1180 });
        await garderEtPoser(page);
        const dans = async () => { const b = await page.locator(BARRE).boundingBox(); return b.x >= 0 && b.x + b.width <= 820 && b.y + b.height <= 1180; };
        expect(await dans()).toBe(true);
        await capture(page, 'e2c-schema-joue-820');
        await ouvrirLAtelier(page);
        await expect(page.locator(BARRE)).toBeVisible();
        expect(await dans()).toBe(true);
        // Dans l'atelier, elle est rangée dans la bande, après « Supprimer l'étape ».
        expect(await page.locator(BANDE + ' > *').evaluateAll((els) => els.map((el) => el.id).filter((id) => /etape/.test(id)))).toEqual(['model-atelier-etape-plus', 'model-atelier-etape-moins', 'model-tableau-etapes']);
        const bande = await page.locator(BANDE).boundingBox();
        expect(bande.x + bande.width).toBeLessThanOrEqual(820);
        await capture(page, 'e2c-atelier-etapes-820');
        // De retour sur le tableau, la barre a repris sa place et joue le schéma.
        await page.locator('#model-atelier-quitter').click();
        await expect(page.locator(BANDE)).toHaveCount(0);
        await expect(page.locator(NOM)).toHaveText('Étape 2 de 2 \u00b7 Trajet');
        expect(await dans()).toBe(true);
    });
});
