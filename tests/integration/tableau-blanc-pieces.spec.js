// Tableau blanc, lot E2-d (31 déc. 2026) — EMOJI, IMAGE SVG, CONTOUR À POINTS, TEXTE À INDICES, PARTAGE DES SIGNES,
// sur la vraie page et la vraie base.
//
// Jugé ici, à la souris :
//   1. ⛔ le nettoyage d'une image SVG : script, contenu étranger, image incluse, lien, gestionnaire d'événement et
//      adresse sortante laissés derrière ; ce qui n'est pas une image SVG est refusé ; l'image nettoyée se peint sans
//      rien exécuter ni rien charger ;
//   2. dans l'atelier : « Autres pièces » pose un emoji figé en image et une image SVG d'un seul bloc ; gardées comme
//      signes, elles tiennent après rechargement ;
//   3. le contour à points : toucher pose un angle, glisser tire une courbe, le premier point ferme en surface ;
//      Annuler retire le dernier point ; la retouche des points ;
//   4. le texte à indices : le champ ordinaire, « Indice », « Exposant », les symboles, l'aperçu ; « Texte… » réécrit ;
//   5. ⛔ le partage : un signe exporté porte la licence et l'auteur·e ; reçu, il va dans sa catégorie, sans doublon ;
//      un fichier abîmé ou hostile est refusé et RIEN n'est écrit ; une image SVG reçue repasse par le nettoyage.
//
// DOSSIER_CAPTURES=<dossier> : enregistre la bande, le contour, la fenêtre du texte et celle du partage.
// PAS jugé ici : Safari, l'iPad, le doigt, le Pencil, le clavier d'emojis d'un vrai appareil.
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

const I = (page, f, ...args) => page.evaluate(([f, args]) => window.TableauBlancPiecesImages[f](...args), [f, args]);
const contour = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.contour());
const GROUPE_CONTOUR = '#model-atelier-contour';
const FORMULE = '#overlay-formule-signe';
const SVG_SAIN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><rect x="0" y="0" width="100" height="50" fill="#d00000"/></svg>';
const SVG_HOSTILE = '<?xml version="1.0"?><!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">'
    + '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="100" height="50" onload="window.__touche = 1">'
    + '<script>window.__touche = 2</script><script xlink:href="https://hostile.test/x.js"/>'
    + '<style>@import url(https://hostile.test/a.css); rect { fill: url(https://hostile.test/b.png) }</style>'
    + '<style>.bleu { fill: #0000d0 }</style>'
    + '<foreignObject width="10" height="10"><div xmlns="http://www.w3.org/1999/xhtml" onclick="window.__touche = 3">x</div></foreignObject>'
    + '<image xlink:href="https://hostile.test/c.png" width="10" height="10"/><image href="data:image/png;base64,AAAA" width="5" height="5"/>'
    + '<a xlink:href="https://hostile.test/"><rect width="1" height="1"/></a>'
    + '<use href="https://hostile.test/d.svg#x"/><use xlink:href="#bon"/>'
    + '<rect id="bon" class="bleu" x="0" y="0" width="100" height="50" onclick="window.__touche = 4" style="stroke: url(javascript:alert(1))" fill="url(#degrade)"/>'
    + '<animate attributeName="href" to="javascript:alert(1)"/><set attributeName="onload" to="x"/>'
    + '<linearGradient id="degrade"><stop offset="0" stop-color="#00d000"/></linearGradient>'
    + '<text x="5" y="20" font-family="serif">Eau</text></svg>';

/** Un point de la surface, en unités du tableau, à une part de la scène (le haut : le bas passe sous l'écran). */
async function pointDeLaScene(page, fx, fy) {
    const v = await page.evaluate(() => window.modelisation.tableauOuvert().moteur.vue());
    const r = await page.locator(SCENE).boundingBox();
    return [Math.round(v.x + r.width * fx / v.z), Math.round(v.y + r.height * fy / v.z)];
}
async function autrePiece(page, sorte) {
    await page.locator('#model-atelier-autres').click();
    await page.locator('#model-atelier-autres-' + sorte).click();
}
async function versLAtelier(page) {
    await demarrer(page);
    await ouvrirLOutil(page);
    await ouvrirLAtelier(page);
}
/** Le fichier qu'un bouton fait télécharger, lu. */
async function telecharge(page, cliquer) {
    const attente = page.waitForEvent('download');
    await cliquer();
    const d = await attente;
    const fs = await import('node:fs');
    return { nom: d.suggestedFilename(), contenu: JSON.parse(fs.readFileSync(await d.path(), 'utf8')) };
}
async function ouvrirLesReglages(page) {
    await page.locator(PALETTE + ' [data-action="tableauBlancSignesUI.ouvrir"]').click();
    await expect(page.locator(REGLAGES)).toBeVisible();
}
async function importer(page, objet, nom = 'signes.json') {
    await page.locator('#signes-fenetre-fichier').setInputFiles({ name: nom, mimeType: 'application/json', buffer: Buffer.from(typeof objet === 'string' ? objet : JSON.stringify(objet)) });
}
const carre = (nom, c) => ({ id: 'x', k: 'signe', nom, x: 0, y: 0, a: 0, s: 1, m: 1, pieces: [{ id: 'x.1', t: 'rect', w: 40, h: 40, c: c || '#cfe0f5' }] });
const fichierDe = (signes) => ({ type: 'luciole-signes', version: 1, signes });

test.describe('Tableau blanc, lot E2-d · le nettoyage d\'une image SVG', () => {
    test('⭐⛔ script, contenu étranger, image incluse, lien, gestionnaire et adresse sortante sont laissés derrière ; le dessin reste', async ({ page }) => {
        await demarrer(page);
        const n = await I(page, 'nettoyerSvg', SVG_HOSTILE);
        expect(n).not.toBeNull();
        expect([n.w, n.h]).toEqual([100, 50]);
        ['script', 'foreignObject', 'onload', 'onclick', 'hostile.test', 'javascript', '@import', '<image', '<a ', 'animate', '<set', 'DOCTYPE', 'xhtml', 'data:'].forEach((mot) => {
            expect(n.svg, mot).not.toContain(mot);
        });
        expect(n.svg).toContain('<rect id="bon" class="bleu" x="0" y="0" width="100" height="50" fill="url(#degrade)"');
        expect(n.svg).toContain('.bleu { fill: #0000d0 }');
        expect(n.svg).toContain('<use href="#bon"');
        expect(n.svg).toContain('linearGradient');
        expect(n.svg).toContain('>Eau</text>');
        expect(n.svg).toContain('viewBox="0 0 100 50"');
        // Nettoyer deux fois ne change plus rien : c'est ce qui permet de reconnaître un signe déjà reçu.
        const encore = await I(page, 'nettoyerSvg', n.svg);
        expect(encore.svg).toBe(n.svg);
        // Les dimensions sont écrites en clair sur la racine : la largeur et la hauteur d'un fichier qui n'a qu'une `viewBox`, et l'inverse.
        expect(n.svg).toMatch(/^<svg[^>]*\sviewBox="0 0 100 50"/);
        const sain = await I(page, 'nettoyerSvg', SVG_SAIN);
        expect(sain.svg).toMatch(/^<svg[^>]*\swidth="100"[^>]*\sheight="50"/);
        // Une balise ou un attribut d'un autre espace de noms ne passe pas pour l'un des nôtres, même s'il en porte le nom.
        const etranger = await I(page, 'nettoyerSvg', '<svg xmlns="http://www.w3.org/2000/svg" xmlns:x="http://autre.test/ns" viewBox="0 0 9 9">'
            + '<x:rect width="7" height="7"/><path d="M0 0h3" x:d="M9 9h9"/></svg>');
        expect(etranger.svg).not.toContain('rect');
        expect(etranger.svg).not.toContain('M9 9');
        expect(etranger.svg).toContain('d="M0 0h3"');
    });

    test('⭐⛔ ce qui n\'est pas une image SVG lisible est refusé', async ({ page }) => {
        await demarrer(page);
        const refuses = {
            vide: '', html: '<html><body><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/></body></html>', 'autre espace': '<svg viewBox="0 0 1 1"><rect/></svg>',
            'mal formé': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect></svg>', 'sans dimensions': '<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>',
            'dimensions en pourcentage': '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><rect/></svg>',
            entité: '<!DOCTYPE svg [<!ENTITY a "aaaa">]><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><text>&a;</text></svg>',
            'trop lourd': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><desc>' + 'x'.repeat(160 * 1024) + '</desc></svg>',
            // Lourd à l'entrée, léger une fois nettoyé (les commentaires ne sont pas repris) : refusé quand même, avant toute lecture.
            'trop lourd à l\'entrée': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><!--' + 'x'.repeat(160 * 1024) + '--><rect/></svg>',
            'une racine qui n\'est pas svg': '<g xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect/></g>',
            texte: 'Bonjour', json: '{"type":"svg"}'
        };
        for (const k of Object.keys(refuses)) expect(await I(page, 'nettoyerSvg', refuses[k]), k).toBeNull();
        expect(await I(page, 'pieceDuSvg', refuses.html)).toBeNull();
        expect(await page.evaluate(() => window.TableauBlancPiecesImages.nettoyerSvg({ toString: () => '<svg/>' }))).toBeNull();
        const trop = await page.evaluate(() => {
            let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1">';
            for (let i = 0; i < 4100; i++) s += '<g/>';
            return window.TableauBlancPiecesImages.nettoyerSvg(s + '</svg>');
        });
        expect(trop).toBeNull();
    });

    test('⭐ la pièce d\'un SVG : un seul bloc, ses proportions gardées, et rien ne s\'exécute ni ne se charge quand elle se peint', async ({ page }) => {
        const demandes = [];
        page.on('request', (r) => { if (/hostile\.test/.test(r.url())) demandes.push(r.url()); });
        await demarrer(page);
        const piece = await I(page, 'pieceDuSvg', SVG_HOSTILE);
        expect(piece.t).toBe('image');
        expect([piece.w, piece.h]).toEqual([144, 72]);
        expect(piece.src.startsWith('data:image/svg+xml;base64,')).toBe(true);
        expect(await page.evaluate((p) => window.TableauBlancSignes.refus({ id: 's', k: 'signe', x: 0, y: 0, pieces: [Object.assign({ id: 's.1' }, p)] }), piece)).toBeNull();
        // Peinte sur un canevas : elle se décode, on la voit (le bleu de sa feuille de style), et le canevas reste lisible.
        const couleur = await page.evaluate(async (p) => {
            const S = window.TableauBlancSignes, Im = window.TableauBlancPiecesImages;
            const signe = { id: 's', k: 'signe', x: 80, y: 40, pieces: [Object.assign({ id: 's.1' }, p)] };
            const c = document.createElement('canvas');
            c.width = 160; c.height = 80;
            const ctx = c.getContext('2d');
            S.peindre(ctx, signe);
            await new Promise((ok) => { const fin = Im.ecouter(() => { fin(); ok(); }); if (!Im.enAttente()) { fin(); ok(); } });
            S.peindre(ctx, signe);
            return Array.from(ctx.getImageData(120, 60, 1, 1).data);
        }, piece);
        expect(couleur[2]).toBeGreaterThan(150);
        expect(couleur[0]).toBeLessThan(60);
        expect(couleur[3]).toBe(255);
        expect(await page.evaluate(() => window.__touche)).toBeUndefined();
        expect(demandes).toEqual([]);
    });

    test('⛔ une adresse refusée n\'est jamais chargée', async ({ page }) => {
        const demandes = [];
        page.on('request', (r) => { if (/hostile\.test/.test(r.url())) demandes.push(r.url()); });
        await demarrer(page);
        expect(await I(page, 'imageDe', 'https://hostile.test/x.png')).toBeNull();
        expect(await I(page, 'enAttente')).toBe(0);
        expect(demandes).toEqual([]);
    });
});

test.describe('Tableau blanc, lot E2-d · emoji et image SVG dans l\'atelier', () => {
    test('⭐ « Emoji… » : ce qui est tapé est figé en une image PNG ; du texte ordinaire est refusé ; Annuler le retire', async ({ page }) => {
        const e = erreurs(page);
        await versLAtelier(page);
        await expect(page.locator('#model-atelier-autres-dropdown .actions-item')).toHaveText(['Emoji…', 'Image SVG…', 'Texte à indices…', 'Contour à points']);
        await autrePiece(page, 'emoji');
        await expect(page.locator('#ui-dialogue-saisie')).toBeVisible();
        await page.locator('#ui-dialogue-saisie').fill('abc');
        await page.locator('#overlay-ui-dialogue .btn-principal, #overlay-ui-dialogue .btn-confirmer').first().click();
        await expect(page.locator('#overlay-ui-dialogue')).toBeVisible();
        expect(await signes(page)).toHaveLength(0);
        await saisir(page, '😀');
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        const s = (await signes(page))[0];
        expect(s.nom).toBe('Emoji');
        expect(s.pieces).toHaveLength(1);
        expect(s.pieces[0]).toMatchObject({ t: 'image', w: 72, h: 72 });
        expect(await I(page, 'estPng', s.pieces[0].src)).toBe(true);
        const taille = await page.evaluate((src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.src = src; }), s.pieces[0].src);
        expect(taille).toEqual([160, 160]);
        expect(await selection(page)).toEqual([s.id]);
        await page.locator('#travaux-btn-undo').click();
        expect(await signes(page)).toHaveLength(0);
        expect(e).toEqual([]);
    });

    test('⭐ « Image SVG… » : le fichier nettoyé devient un signe d\'un seul bloc, au nom du fichier ; gardé, il tient après rechargement', async ({ page }) => {
        const e = erreurs(page);
        await versLAtelier(page);
        await page.locator('#model-atelier-svg-fichier').setInputFiles({ name: 'Bécher gradué.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(SVG_SAIN) });
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        const s = (await signes(page))[0];
        expect(s.nom).toBe('Bécher gradué');
        expect(s.pieces[0]).toMatchObject({ t: 'image', w: 144, h: 72 });
        // On le voit : du rouge à sa place.
        const b = await boiteDe(page, s.id);
        await expect.poll(async () => {
            const p = await aLEcran(page, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2);
            return page.evaluate(([x, y]) => Array.from(document.querySelectorAll('#model-tableau-scene canvas')).some((c) => {
                const r = c.getBoundingClientRect(), k = c.width / r.width;
                const d = c.getContext('2d').getImageData(Math.round((x - r.left) * k), Math.round((y - r.top) * k), 1, 1).data;
                return d[0] > 180 && d[1] < 40 && d[3] > 200;
            }), p);
        }).toBe(true);
        await capture(page, 'e2d-01-image-svg');
        // « Dégrouper » n'a rien à en tirer : un seul bloc.
        await expect(page.locator('#model-atelier-degrouper')).toBeDisabled();
        await garderComme(page, 'signe', 'Bécher');
        const gardes = await signesGardes(page);
        expect(gardes).toHaveLength(1);
        expect(gardes[0].signe.pieces[0].src).toBe(s.pieces[0].src);
        await page.evaluate(() => db.flush());
        await recharger(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        await ouvrirLaPalette(page);
        await expect(caseDe(page, 'Bécher')).toBeVisible();
        // Posé sur un tableau, il s'y peint.
        await caseDe(page, 'Bécher').click();
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        expect((await signes(page))[0].pieces[0].src).toBe(s.pieces[0].src);
        expect(e).toEqual([]);
    });

    test('⛔ un fichier hostile entre nettoyé ; un fichier qui n\'est pas une image SVG est refusé et rien n\'est posé', async ({ page }) => {
        const e = erreurs(page);
        const demandes = [];
        page.on('request', (r) => { if (/hostile\.test/.test(r.url())) demandes.push(r.url()); });
        await versLAtelier(page);
        await page.locator('#model-atelier-svg-fichier').setInputFiles({ name: 'piège.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(SVG_HOSTILE) });
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        const texte = await I(page, 'texteDuSvg', (await signes(page))[0].pieces[0].src);
        ['script', 'foreignObject', 'onload', 'hostile.test', 'javascript'].forEach((mot) => expect(texte, mot).not.toContain(mot));
        await page.locator('#model-atelier-svg-fichier').setInputFiles({ name: 'faux.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<html><script>window.__touche = 9</script></html>') });
        await expect(page.locator('.notification, .toast, [role="alert"]').filter({ hasText: 'Image non ajoutée' }).first()).toBeVisible();
        expect(await signes(page)).toHaveLength(1);
        expect(await page.evaluate(() => window.__touche)).toBeUndefined();
        expect(demandes).toEqual([]);
        // Un fichier trop lourd n'est même pas lu.
        await page.locator('#notifications-pile .notification-ok').first().click();
        await expect(page.locator('.notification, .toast, [role="alert"]').filter({ hasText: 'Image non ajoutée' })).toHaveCount(0);
        await page.evaluate(() => { window.__lus = 0; const lire = Blob.prototype.text; Blob.prototype.text = function () { window.__lus++; return lire.call(this); }; });
        await page.locator('#model-atelier-svg-fichier').setInputFiles({ name: 'lourd.svg', mimeType: 'image/svg+xml',
            buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><!--' + 'x'.repeat(160 * 1024) + '--><rect/></svg>') });
        await expect(page.locator('.notification, .toast, [role="alert"]').filter({ hasText: 'Image non ajoutée' }).first()).toBeVisible();
        expect(await page.evaluate(() => window.__lus)).toBe(0);
        expect(await signes(page)).toHaveLength(1);
        expect(e).toEqual([]);
    });
});

test.describe('Tableau blanc, lot E2-d · le contour à points', () => {
    test('⭐ toucher pose un angle, glisser tire une courbe, le premier point ferme en surface ; Annuler retire le dernier point', async ({ page }) => {
        const e = erreurs(page);
        await versLAtelier(page);
        await choisir(page, 'stylo');   // quel que soit l'outil de la barre
        await autrePiece(page, 'contour');
        await expect(page.locator(GROUPE_CONTOUR + '-aide')).toBeVisible();
        await expect(page.locator(GROUPE_CONTOUR + '-terminer')).toBeHidden();
        const A = await pointDeLaScene(page, 0.4, 0.3), B = await pointDeLaScene(page, 0.6, 0.3), C = await pointDeLaScene(page, 0.5, 0.48), D = await pointDeLaScene(page, 0.45, 0.5);
        await cliquer(page, A[0], A[1]);
        await cliquer(page, B[0], B[1]);
        expect((await contour(page)).trace).toBe(2);
        await expect(page.locator(GROUPE_CONTOUR + '-terminer')).toBeVisible();
        await expect(page.locator(GROUPE_CONTOUR + '-surface-fin')).toBeHidden();
        await cliquer(page, D[0], D[1]);
        expect((await contour(page)).trace).toBe(3);
        await page.locator('#travaux-btn-undo').click();
        expect((await contour(page)).trace).toBe(2);
        await glisser(page, C, [C[0] - 60, C[1]]);   // un point courbé
        expect((await contour(page)).trace).toBe(3);
        await capture(page, 'e2d-02-contour-trace');
        expect(await signes(page)).toHaveLength(0);
        expect(await objets(page)).toHaveLength(0);   // le stylo n'a rien écrit pendant le tracé
        await cliquer(page, A[0], A[1]);
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        const s = (await signes(page))[0], p = s.pieces[0];
        expect(s.nom).toBe('Contour');
        expect(p.t).toBe('dessin');
        expect(p.f).toBe(1);
        expect(p.tr).toBeUndefined();
        expect(p.pts).toHaveLength(18);
        expect(p.pts.slice(14, 18).map(Math.round)).toEqual([60, 0, -60, 0]);
        expect(p.d).toContain('C');
        expect(p.d.slice(-1)).toBe('Z');
        expect((await contour(page)).trace).toBeNull();
        expect(await selection(page)).toEqual([s.id]);
        await expect(page.locator(GROUPE_CONTOUR + '-aide')).toBeHidden();
        await expect(page.locator(GROUPE_CONTOUR + '-points')).toBeVisible();
        // Un seul geste : Annuler retire le contour entier.
        await page.locator('#travaux-btn-undo').click();
        expect(await signes(page)).toHaveLength(0);
        expect(e).toEqual([]);
    });

    test('toucher le dernier point termine un contour ouvert ; « Abandonner » et Échap ne posent rien', async ({ page }) => {
        await versLAtelier(page);
        const A = await pointDeLaScene(page, 0.4, 0.3), B = await pointDeLaScene(page, 0.6, 0.3), C = await pointDeLaScene(page, 0.5, 0.45);
        await autrePiece(page, 'contour');
        await cliquer(page, A[0], A[1]);
        await cliquer(page, B[0], B[1]);
        await page.locator(GROUPE_CONTOUR + '-abandonner').click();
        expect((await contour(page)).trace).toBeNull();
        expect(await signes(page)).toHaveLength(0);
        await autrePiece(page, 'contour');
        await cliquer(page, A[0], A[1]);
        await cliquer(page, B[0], B[1]);
        await page.keyboard.press('Escape');
        expect((await contour(page)).trace).toBeNull();
        expect(await signes(page)).toHaveLength(0);
        // Un seul point ne fait pas un contour : le finir ne pose rien.
        await autrePiece(page, 'contour');
        await cliquer(page, A[0], A[1]);
        expect(await page.evaluate(() => window.modelisation.tableauOuvert().moteur.finirLeContour(false))).toBe(false);
        expect((await contour(page)).trace).toBeNull();
        expect(await signes(page)).toHaveLength(0);
        await autrePiece(page, 'contour');
        await cliquer(page, A[0], A[1]);
        await cliquer(page, B[0], B[1]);
        await cliquer(page, C[0], C[1]);
        await cliquer(page, C[0], C[1]);
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        const p = (await signes(page))[0].pieces[0];
        expect(p.tr).toBe(1);
        expect(p.f).toBeUndefined();
        expect(p.pts).toHaveLength(18);
        // « Fermer en surface », par le bouton.
        await page.locator('#travaux-btn-undo').click();
        await autrePiece(page, 'contour');
        for (const q of [A, B, C]) await cliquer(page, q[0], q[1]);
        await page.locator(GROUPE_CONTOUR + '-surface-fin').click();
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        expect((await signes(page))[0].pieces[0].f).toBe(1);
    });

    test('⭐ « Points » : déplacer un point, en ajouter un, courber, retirer, ouvrir ; chaque geste s\'annule', async ({ page }) => {
        const e = erreurs(page);
        await versLAtelier(page);
        await choisir(page, 'selection');
        const A = await pointDeLaScene(page, 0.4, 0.3), B = await pointDeLaScene(page, 0.6, 0.3), C = await pointDeLaScene(page, 0.5, 0.48);
        await autrePiece(page, 'contour');
        for (const q of [A, B, C, A]) await cliquer(page, q[0], q[1]);
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        const id = (await signes(page))[0].id;
        const piece = async () => (await signes(page)).filter((o) => o.id === id)[0].pieces[0];
        await expect(page.locator(GROUPE_CONTOUR + '-plus')).toBeHidden();
        await page.locator(GROUPE_CONTOUR + '-points').click();
        await expect(page.locator(GROUPE_CONTOUR + '-points')).toHaveAttribute('aria-pressed', 'true');
        expect(await contour(page)).toMatchObject({ retouche: true, point: 0, pris: { points: 3, ferme: true, surface: true } });
        await capture(page, 'e2d-03-contour-points');
        // Déplacer le deuxième point : lui seul bouge, et il devient le point courant.
        const avant = await piece();
        await glisser(page, B, [B[0] + 40, B[1] - 20]);
        const apres = await piece();
        expect(apres.pts.slice(6, 8).map(Math.round)).toEqual([Math.round(avant.pts[6] + 40), Math.round(avant.pts[7] - 20)]);
        expect(apres.pts.slice(0, 6)).toEqual(avant.pts.slice(0, 6));
        expect(apres.d).not.toBe(avant.d);
        expect((await contour(page)).point).toBe(1);
        expect(await selection(page)).toEqual([id]);
        await page.locator(GROUPE_CONTOUR + '-plus').click();
        expect((await piece()).pts).toHaveLength(24);
        expect((await contour(page)).point).toBe(2);
        // Le point ajouté sur un côté droit est un angle ; « Courber / Angle » lui donne ses tiges.
        expect((await piece()).pts.slice(14, 18)).toEqual([0, 0, 0, 0]);
        await page.locator(GROUPE_CONTOUR + '-courber').click();
        expect((await piece()).pts.slice(14, 18).some((v) => v !== 0)).toBe(true);
        await page.locator(GROUPE_CONTOUR + '-moins').click();
        expect((await piece()).pts).toHaveLength(18);
        await expect(page.locator(GROUPE_CONTOUR + '-surface')).toHaveAttribute('aria-pressed', 'true');
        await page.locator(GROUPE_CONTOUR + '-surface').click();
        expect((await piece()).tr).toBe(1);
        expect((await piece()).f).toBe(1);
        await expect(page.locator(GROUPE_CONTOUR + '-fermer')).toHaveText('Ouvrir le contour');
        await page.locator(GROUPE_CONTOUR + '-fermer').click();
        expect((await piece()).f).toBeUndefined();
        await expect(page.locator(GROUPE_CONTOUR + '-fermer')).toHaveText('Fermer le contour');
        await expect(page.locator(GROUPE_CONTOUR + '-surface')).toBeHidden();
        // Six gestes, six « Annuler » : le contour d'origine.
        for (let i = 0; i < 6; i++) await page.locator('#travaux-btn-undo').click();
        expect((await piece()).pts).toEqual(avant.pts);
        expect((await piece()).d).toBe(avant.d);
        await cliquer(page, Math.round((A[0] + B[0] + C[0]) / 3), Math.round((A[1] + B[1] + C[1]) / 3));   // après Annuler, on le reprend
        expect(await selection(page)).toEqual([id]);
        expect((await contour(page)).retouche).toBe(true);   // repris, il retrouve ses points : « Points » est resté allumé pour lui
        // Un geste que la retouche ne connaît pas est refusé, rien ne change.
        for (const geste of ['chemin', 'poignees', 'signeDe', 'etat']) {
            expect(await page.evaluate((g) => window.modelisation.tableauOuvert().moteur.changerLeContour(g), geste), geste).toBe(false);
        }
        expect((await signes(page)).map((o) => o.k)).toEqual(['signe']);
        expect((await piece()).pts).toEqual(avant.pts);
        // Un AUTRE contour, tracé puis pris : la retouche du premier ne passe pas sur lui.
        await autrePiece(page, 'contour');
        const H = await pointDeLaScene(page, 0.12, 0.25), J = await pointDeLaScene(page, 0.24, 0.25), L = await pointDeLaScene(page, 0.18, 0.37);
        for (const q of [H, J, L, H]) await cliquer(page, q[0], q[1]);
        await expect.poll(async () => (await signes(page)).length).toBe(2);
        expect(await contour(page)).toMatchObject({ retouche: false, pris: { points: 3 } });
        await expect(page.locator(GROUPE_CONTOUR + '-plus')).toBeHidden();
        // Prendre autre chose éteint la retouche, et « Points » ne s'allume que sur un contour.
        await poserPiece(page, 'rect');
        expect((await contour(page)).retouche).toBe(false);
        expect(await page.evaluate(() => window.modelisation.tableauOuvert().moteur.retoucherLeContour(true))).toBe(false);
        expect(e).toEqual([]);
    });

    test('un contour se garde comme signe et tient après rechargement de la surface', async ({ page }) => {
        await versLAtelier(page);
        const A = await pointDeLaScene(page, 0.4, 0.3), B = await pointDeLaScene(page, 0.6, 0.3), C = await pointDeLaScene(page, 0.5, 0.48);
        await autrePiece(page, 'contour');
        for (const q of [A, B, C, A]) await cliquer(page, q[0], q[1]);
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        const avant = (await signes(page))[0];
        await garderComme(page, 'signe', 'Feuille');
        expect((await signesGardes(page))[0].signe.pieces[0].pts).toEqual(avant.pieces[0].pts);
        await attendreEnregistre(page);
        await recharger(page);
        await ouvrirLOutil(page);
        await ouvrirLAtelier(page);
        const revenu = (await signes(page))[0];
        expect(revenu.pieces[0].pts).toEqual(avant.pieces[0].pts);
        expect(await page.evaluate((s) => window.TableauBlancContour.estContour(s), revenu)).toBe(true);
    });
});

test.describe('Tableau blanc, lot E2-d · le texte à indices', () => {
    test('⭐ on appuie avant de taper, ou on choisit des caractères déjà tapés ; les symboles s\'insèrent ; l\'aperçu suit', async ({ page }) => {
        const e = erreurs(page);
        await versLAtelier(page);
        await autrePiece(page, 'formule');
        await expect(page.locator(FORMULE)).toBeVisible();
        const champ = page.locator('#formule-signe-texte');
        await expect(champ).toBeFocused();
        expect(await champ.evaluate((el) => [el.tagName, el.type, el.isContentEditable])).toEqual(['INPUT', 'text', false]);
        const vide = await page.evaluate(() => { const c = document.getElementById('formule-signe-apercu'); return c.toDataURL(); });
        await page.locator('#formule-signe-confirmer').click();
        await expect(page.locator(FORMULE + ' [role="alert"]')).toBeVisible();
        await page.keyboard.type('H');
        await page.locator('#formule-signe-indice').click();
        await expect(page.locator('#formule-signe-indice')).toHaveAttribute('aria-pressed', 'true');
        await expect(champ).toBeFocused();
        await page.keyboard.type('2');
        await page.locator('#formule-signe-indice').click();
        await page.keyboard.type('O');
        await expect(page.locator(FORMULE)).toHaveAttribute('data-fm', 'nbn');
        await page.locator('#formule-signe-symbole-1').click();
        await expect(champ).toHaveValue('H2O→');
        await page.keyboard.type('x2');
        // Choisir le dernier caractère, puis « Exposant ».
        await champ.evaluate((el) => el.setSelectionRange(5, 6));
        await page.locator('#formule-signe-exposant').click();
        await expect(page.locator(FORMULE)).toHaveAttribute('data-fm', 'nbnnnh');
        await expect(page.locator('#formule-signe-exposant')).toHaveAttribute('aria-pressed', 'false');
        expect(await page.evaluate(() => document.getElementById('formule-signe-apercu').toDataURL())).not.toBe(vide);
        await capture(page, 'e2d-04-texte-a-indices');
        await page.locator('#formule-signe-confirmer').click();
        await expect(page.locator(FORMULE)).toHaveCount(0);
        await expect.poll(async () => (await signes(page)).length).toBe(1);
        const s = (await signes(page))[0];
        expect(s.pieces[0]).toMatchObject({ t: 'texte', txt: 'H2O→x2', fm: 'nbnnnh' });
        // « Texte… » réécrit le texte pris : sa place ne change pas, Annuler remet l'ancien.
        await expect(page.locator(GROUPE_CONTOUR + '-texte')).toBeVisible();
        await page.locator(GROUPE_CONTOUR + '-texte').click();
        await expect(champ).toHaveValue('H2O→x2');
        await expect(page.locator(FORMULE)).toHaveAttribute('data-fm', 'nbnnnh');
        await champ.evaluate((el) => el.setSelectionRange(0, 6));
        await page.keyboard.type('CO');
        await page.locator('#formule-signe-indice').click();
        await page.keyboard.type('2');
        await page.keyboard.press('Enter');
        await expect(page.locator(FORMULE)).toHaveCount(0);
        const t = (await signes(page))[0];
        expect(t.id).toBe(s.id);
        expect([t.x, t.y]).toEqual([s.x, s.y]);
        expect(t.pieces[0]).toMatchObject({ txt: 'CO2', fm: 'nnb', z: s.pieces[0].z });
        // Le signe réécrit reste LE signe pris, quel que soit l'id qu'on lui tend.
        expect(await page.evaluate((t) => window.modelisation.tableauOuvert().moteur.remplacerLeSignePris(Object.assign({}, t, { id: 'un-autre' })), t)).toBe(true);
        expect((await signes(page)).map((o) => o.id)).toEqual([s.id]);
        await page.locator('#travaux-btn-undo').click();
        await page.locator('#travaux-btn-undo').click();
        expect((await signes(page))[0].pieces[0].txt).toBe('H2O→x2');
        // Échap ne change rien.
        await choisir(page, 'selection');
        await cliquer(page, s.x, s.y);
        await expect(page.locator(GROUPE_CONTOUR + '-texte')).toBeVisible();
        await page.locator(GROUPE_CONTOUR + '-texte').click();
        await page.keyboard.type('zzz');
        await page.keyboard.press('Escape');
        await expect(page.locator(FORMULE)).toHaveCount(0);
        expect((await signes(page))[0].pieces[0].txt).toBe('H2O→x2');
        // Un champ plein (300 caractères) ne reçoit plus de symbole.
        await page.locator(GROUPE_CONTOUR + '-texte').click();
        await champ.fill('a'.repeat(300));
        await page.locator('#formule-signe-symbole-2').click();
        await expect(champ).toHaveValue('a'.repeat(300));
        await page.keyboard.press('Escape');
        expect(e).toEqual([]);
    });
});

test.describe('Tableau blanc, lot E2-d · partager des signes', () => {
    async function versLesReglages(page) {
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        await ouvrirLaPalette(page);
        await ouvrirLesReglages(page);
    }

    test('⭐ un signe exporté porte la licence et l\'auteur·e ; reçu ailleurs, il va dans sa catégorie ; reçu deux fois, il n\'est pas doublé', async ({ page }) => {
        const e = erreurs(page);
        await versLesReglages(page);
        await page.evaluate(() => {
            const K = window.TableauBlancCollections;
            const cat = K.creerCategorie('Verrerie');
            K.garder({ id: 'x', k: 'signe', nom: 'Bécher', x: 0, y: 0, a: 0, s: 1, m: 1, pieces: [{ id: 'x.1', t: 'rect', w: 40, h: 60, c: '#cfe0f5' }] }, { categorie: cat.id });
            K.garder({ id: 'y', k: 'signe', nom: 'Fiole', x: 0, y: 0, a: 0, s: 1, m: 1, pieces: [{ id: 'y.1', t: 'tri', w: 40, h: 60, c: '#cfe0f5' }] }, { categorie: cat.id });
            window.tableauBlancSignesUI.rafraichir();
        });
        await expect(page.locator(REGLAGES + ' .signes-licence')).toContainText('CC BY-NC-SA 4.0');
        await capture(page, 'e2d-05-partage');
        const rangee = page.locator(REGLAGES + ' .signes-rangee', { hasText: 'Bécher' });
        const un = await telecharge(page, () => rangee.locator('[data-geste="exporterSigne"]').click());
        expect(un.nom).toMatch(/^signes-becher-\d{4}-\d{2}-\d{2}\.json$/);
        expect(un.contenu.type).toBe('luciole-signes');
        expect(un.contenu.metadata_cc.licence).toBe('CC BY-NC-SA 4.0');
        const auteur = await page.evaluate(() => window.obtenirIdentiteCCUtilisateur());
        expect(un.contenu.metadata_cc.auteur_original).toBe(auteur);
        expect(un.contenu.signes).toHaveLength(1);
        expect(un.contenu.signes[0]).toMatchObject({ nom: 'Bécher', categorie: 'Verrerie', auteur });
        const categorie = await telecharge(page, () => page.locator(REGLAGES + ' .signes-categorie', { hasText: 'Verrerie' }).locator('[data-geste="exporterCategorie"]').click());
        expect(categorie.contenu.signes.map((s) => s.nom)).toEqual(['Bécher', 'Fiole']);
        const tout = await telecharge(page, () => page.locator(REGLAGES + ' [data-geste="exporterTout"]').click());
        expect(tout.contenu.signes).toHaveLength(2);
        // Une catégorie fournie n'a pas de bouton « Exporter » : ses signes sont ceux de Luciole.
        await expect(page.locator(REGLAGES + ' .signes-categorie', { has: page.locator('.signes-marque', { hasText: 'Fournie par Luciole' }) }).first().locator('[data-geste="exporterCategorie"]')).toHaveCount(0);

        // Chez quelqu'un d'autre : une palette vide.
        await page.evaluate(async () => { db.setSync('signesTableauBlanc', []); db.setSync('signesReglages', null); await db.flush(); window.tableauBlancSignesUI.rafraichir(); });
        categorie.contenu.signes.forEach((s) => { s.auteur = 'Camille Tremblay-Fictif'; });
        await importer(page, categorie.contenu);
        await expect.poll(async () => (await signesGardes(page)).length).toBe(2);
        const R = await reglages(page);
        expect(R.categories.map((c) => c.nom)).toEqual(['Verrerie']);
        expect((await signesGardes(page)).map((f) => [f.nom, f.categorie, f.auteur])).toEqual([['Bécher', R.categories[0].id, 'Camille Tremblay-Fictif'], ['Fiole', R.categories[0].id, 'Camille Tremblay-Fictif']]);
        await expect(page.locator(REGLAGES + ' .signes-rangee', { hasText: 'Bécher' }).locator('.signes-auteur')).toHaveText('par Camille Tremblay-Fictif');
        await expect(caseDe(page, 'Bécher')).toHaveCount(1);
        // Reçu une deuxième fois : rien de plus.
        await importer(page, categorie.contenu);
        await expect(page.locator('.notification, .toast, [role="status"], [role="alert"]').filter({ hasText: 'Aucun signe ajouté' }).first()).toBeVisible();
        expect(await signesGardes(page)).toHaveLength(2);
        expect((await reglages(page)).categories).toHaveLength(1);
        // Renvoyé à une autre personne, il garde le nom de son auteur·e.
        const renvoi = await telecharge(page, () => page.locator(REGLAGES + ' [data-geste="exporterTout"]').click());
        expect(renvoi.contenu.signes.map((s) => s.auteur)).toEqual(['Camille Tremblay-Fictif', 'Camille Tremblay-Fictif']);
        expect(e).toEqual([]);
    });

    test('⭐⛔ un fichier abîmé ou hostile est refusé, et RIEN n\'est écrit', async ({ page }) => {
        const e = erreurs(page);
        await versLesReglages(page);
        await page.evaluate(async () => {
            window.TableauBlancCollections.garder({ id: 'x', k: 'signe', nom: 'Déjà là', x: 0, y: 0, a: 0, s: 1, m: 1, pieces: [{ id: 'x.1', t: 'rect', w: 40, h: 60, c: '#cfe0f5' }] });
            await db.flush();
        });
        // Les signes, leurs réglages, la surface de l'atelier et les tableaux : ce qu'un import pourrait toucher.
        const sansLaVue = async () => { const c = await cles(page), g = {}; Object.keys(c).filter((k) => /^signes|tableau/i.test(k) && !/appareil/.test(k)).forEach((k) => { g[k] = c[k]; }); return g; };
        const avant = await sansLaVue();
        expect(Object.keys(avant)).toContain('signesTableauBlanc');
        const bon = { nom: 'Bon', categorie: 'Neuve', signe: carre('Bon', '#111111') };
        const refuses = {
            'pas du JSON': '{"type":"luciole-signes","signes":[',
            'un autre fichier de Luciole': { type: 'monitorage-tampons', version: 1, tampons: [] },
            'une sorte de pièce inconnue': fichierDe([bon, { nom: 'x', signe: Object.assign(carre('x'), { pieces: [{ id: 'a', t: 'script', code: 'alert(1)' }] }) }]),
            'un lien à la place d\'une image': fichierDe([bon, { nom: 'x', signe: Object.assign(carre('x'), { pieces: [{ id: 'a', t: 'image', w: 10, h: 10, src: 'https://hostile.test/x.png' }] }) }]),
            'un faux PNG': fichierDe([bon, { nom: 'x', signe: Object.assign(carre('x'), { pieces: [{ id: 'a', t: 'image', w: 10, h: 10, src: 'data:image/png;base64,' + Buffer.from('<script>').toString('base64') }] }) }]),
            'une image SVG illisible': fichierDe([bon, { nom: 'x', signe: Object.assign(carre('x'), { pieces: [{ id: 'a', t: 'image', w: 10, h: 10, src: 'data:image/svg+xml;base64,' + Buffer.from('<html><script>window.__touche = 5</script></html>').toString('base64') }] }) }]),
            'un chemin hostile': fichierDe([bon, { nom: 'x', signe: Object.assign(carre('x'), { pieces: [{ id: 'a', t: 'dessin', d: 'M0 0"><script>' }] }) }]),
            'trop de signes': fichierDe(new Array(201).fill(bon))
        };
        for (const k of Object.keys(refuses)) {
            await importer(page, refuses[k]);
            await expect(page.locator('.notification, .toast, [role="alert"]').filter({ hasText: 'Rien n’a été ajouté' }).first(), k).toBeVisible();
            expect(await sansLaVue(), k).toEqual(avant);
            await expect(page.locator('#signes-fenetre-fichier')).toHaveValue('');   // vidé : le même fichier peut être choisi de nouveau
            await page.locator('#notifications-pile .notification-ok').first().click();   // un refus reste jusqu'à « OK »
            await expect(page.locator('.notification, .toast, [role="alert"]').filter({ hasText: 'Rien n’a été ajouté' })).toHaveCount(0);
        }
        expect(await page.evaluate(() => window.__touche)).toBeUndefined();
        // Plus de 5 Mo : le fichier n'est même pas lu.
        await page.evaluate(() => { window.__lus = 0; const lire = Blob.prototype.text; Blob.prototype.text = function () { window.__lus++; return lire.call(this); }; });
        await importer(page, JSON.stringify(fichierDe([bon])) + ' '.repeat(5 * 1024 * 1024));
        await expect(page.locator('.notification, .toast, [role="alert"]').filter({ hasText: 'Fichier trop volumineux' }).first()).toBeVisible();
        expect(await page.evaluate(() => window.__lus)).toBe(0);
        expect(await sansLaVue()).toEqual(avant);
        expect(e).toEqual([]);
    });

    test('⭐⛔ une image SVG reçue dans un signe repasse par le nettoyage avant d\'être rangée', async ({ page }) => {
        const demandes = [];
        page.on('request', (r) => { if (/hostile\.test/.test(r.url())) demandes.push(r.url()); });
        await versLesReglages(page);
        const src = 'data:image/svg+xml;base64,' + Buffer.from(SVG_HOSTILE).toString('base64');
        await importer(page, fichierDe([{ nom: 'Piégé', signe: Object.assign(carre('Piégé'), { pieces: [{ id: 'a', t: 'image', w: 100, h: 50, src }] }) }]));
        await expect.poll(async () => (await signesGardes(page)).length).toBe(1);
        const range = (await signesGardes(page))[0].signe.pieces[0].src;
        expect(range).not.toBe(src);
        const texte = await I(page, 'texteDuSvg', range);
        ['script', 'foreignObject', 'onload', 'onclick', 'hostile.test', 'javascript', '<image'].forEach((mot) => expect(texte, mot).not.toContain(mot));
        expect(texte).toContain('<rect id="bon"');
        // Sa vignette se peint dans la palette sans rien exécuter ni rien charger.
        await expect(caseDe(page, 'Piégé')).toHaveCount(1);
        await expect.poll(() => I(page, 'enAttente')).toBe(0);
        expect(await page.evaluate(() => window.__touche)).toBeUndefined();
        expect(demandes).toEqual([]);
    });

    test('⛔ en démonstration, rien n\'est reçu', async ({ page }) => {
        await versLesReglages(page);
        await page.evaluate(() => { window.TableauBlancBibliotheque.estDeLaDemo = () => true; });
        const avant = [await signesGardes(page), await reglages(page)];
        await importer(page, fichierDe([{ nom: 'Bon', signe: carre('Bon') }]));
        await expect(page.locator('.notification, .toast, [role="alert"]').filter({ hasText: 'Mode démonstration' }).first()).toBeVisible();
        expect([await signesGardes(page), await reglages(page)]).toEqual(avant);
        expect(avant[0]).toEqual([]);
    });
});

test.describe('Tableau blanc, lot E2-d · à 820 px', () => {
    test.use({ viewport: { width: 820, height: 1180 } });
    test('la bande de l\'atelier tient avec « Autres pièces » et le groupe du contour', async ({ page }) => {
        await versLAtelier(page);
        await autrePiece(page, 'contour');
        const A = await pointDeLaScene(page, 0.4, 0.3), B = await pointDeLaScene(page, 0.6, 0.3), C = await pointDeLaScene(page, 0.5, 0.4);
        for (const q of [A, B, C]) await cliquer(page, q[0], q[1]);
        const bande = await page.locator(BANDE).boundingBox();
        for (const id of ['#model-atelier-autres', GROUPE_CONTOUR + '-terminer', GROUPE_CONTOUR + '-surface-fin', GROUPE_CONTOUR + '-abandonner']) {
            const b = await page.locator(id).boundingBox();
            expect(b.x, id).toBeGreaterThanOrEqual(0);
            expect(b.x + b.width, id).toBeLessThanOrEqual(820);
            expect(b.height, id).toBeGreaterThanOrEqual(44);
        }
        expect(bande.width).toBeLessThanOrEqual(820);
        await capture(page, 'e2d-06-bande-820');
        await page.locator(GROUPE_CONTOUR + '-surface-fin').click();
        await page.locator(GROUPE_CONTOUR + '-points').click();
        await capture(page, 'e2d-07-points-820');
    });
});
