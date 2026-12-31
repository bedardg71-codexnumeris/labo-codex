// Tableau blanc, lot B2 (28 déc. 2026) — LES OBJETS DU TABLEAU, sur la vraie page et la vraie base.
// Le tableau vide du lot B1 ne portait que le Stylo, le Surligneur et la Gomme. Il porte maintenant le reste de la
// barre d'Annoter : Formes, Lignes, Tampons, Codes, Texte, Sélection, Dupliquer, corbeille.
// La géométrie des objets est jugée en Vitest (tableau-blanc-contenu.test.js), leur dessin dans annotation-dessin.test.js.
// Break-tests : dits à la fin du fichier.
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

test.use({ viewport: { width: 1180, height: 820 } });

const TRIMESTRES = [
    { id: 'a2026', nom: 'Automne 2026', session: 'A', annee: '2026', actif: false },
    { id: 'h2027', nom: 'Hiver 2027', session: 'H', annee: '2027', actif: true }
];
const COURS = [{ id: 'C_BANC_1', codeCours: '601-101', nomCours: 'Cours du banc' }];
const GROUPES = [
    { id: 'GC_A', coursId: 'C_BANC_1', groupeNum: '00001', trimestreId: 'h2027', actif: true },
    { id: 'GC_B', coursId: 'C_BANC_1', groupeNum: '00002', trimestreId: 'h2027', actif: false }
];
const ESPACE = { trimestres: TRIMESTRES, trimestreActif: 'h2027', cours: COURS, h2027_groupesCours: GROUPES };

const SCENE = '#model-tableau-scene';
const CADRE = '#model-conteneur-document';

async function preparer(page) {
    await page.evaluate(() => {
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
        if (window.Codex) window.Codex.proposerAvantSuppression = async () => true;
    });
}

async function demarrer(page, espace = ESPACE) {
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async (donnees) => {
        Object.keys(donnees).forEach((k) => db.setSync(k, donnees[k]));
        await db.flush();
    }, espace);
    await recharger(page);
}

async function recharger(page) {
    await page.reload();
    await attendreApplication(page);
    await preparer(page);
}

async function ouvrirLOutil(page) {
    await page.evaluate(() => { afficherSection('animation'); });
    await expect(page.locator('#model-toolbar')).toBeVisible();
}

/** Ce que la base porte : les fiches du trimestre, et le contenu de chaque tableau. */
const base = (page, trimestre = 'h2027') => page.evaluate(async (t) => {
    const fiches = db.getSync(t + '_tableauxBlancs', null);
    const contenus = {};
    // Le contenu d'un tableau est une clé à la demande : `getSync` ne la voit pas, elle se lit par `get`.
    for (const k of db.keysSync().filter((c) => c.indexOf(t + '_tableauBlanc_') === 0)) contenus[k.slice((t + '_tableauBlanc_').length)] = await db.get(k, null);
    return { fiches, contenus };
}, trimestre);

/** Le tableau ouvert, tel que le moteur le tient. */
const ouvert = (page) => page.evaluate(() => {
    const t = window.modelisation.tableauOuvert();
    return t ? { id: t.id, trimestreId: t.trimestreId, objets: t.moteur.contenu().objets.length, vue: t.moteur.vue(), fond: t.moteur.fond(), aEnregistrer: t.aEnregistrer } : null;
});

async function nouveauTableau(page) {
    const avant = await ouvert(page);
    await page.locator('#model-btn-tableaux').click();
    await page.locator('#model-tableaux-dropdown .tableau-menu-nouveau').click();
    await expect.poll(async () => { const o = await ouvert(page); return o && (!avant || o.id !== avant.id) ? o.id : null; }).not.toBeNull();
    await expect(page.locator(SCENE)).toBeVisible();
    await caler(page);
    return (await ouvert(page)).id;
}

/**
 * Cale la scène sur un pixel entier de l'écran. Safari arrondit la position d'une souris au pixel ; une scène posée à
 * un demi-pixel décalerait donc chaque point du banc de 0,5, sans que rien ne soit faux dans l'app.
 */
const caler = (page) => page.evaluate((sel) => {
    const s = document.querySelector(sel);
    const r = s.getBoundingClientRect();
    s.style.transform = 'translate(' + (Math.round(r.left) - r.left) + 'px,' + (Math.round(r.top) - r.top) + 'px)';
}, SCENE);

const outil = (page, nom) => page.locator(CADRE + ' .barre2-outils [data-outil="' + nom + '"]').first();

/** Un trait à la souris, en coordonnées de la scène. */
async function tracer(page, points) {
    const r = await page.locator(SCENE).boundingBox();
    await page.mouse.move(r.x + points[0][0], r.y + points[0][1]);
    await page.mouse.down();
    for (const p of points.slice(1)) await page.mouse.move(r.x + p[0], r.y + p[1], { steps: 4 });
    await page.mouse.up();
}
const ligne = (x1, y1, x2, y2) => [[x1, y1], [(x1 + x2) / 2, (y1 + y2) / 2], [x2, y2]];

/** Attend que le tableau ouvert soit écrit dans la base. */
async function attendreEnregistre(page) {
    await expect.poll(async () => (await ouvert(page)).aEnregistrer, { timeout: 8000 }).toBe(false);
    await page.evaluate(() => db.flush());
}

/** La part de pixels non blancs d'une couche du tableau (0 : rien de peint). */
const encre = (page, rang) => page.evaluate((rang) => {
    const c = document.querySelectorAll('#model-tableau-scene canvas:not(.tableau-couche-images)')[rang];
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n;
}, rang);

test.beforeEach(async ({ page }) => {
    page.setDefaultTimeout(20000);
    page.on('dialog', (d) => d.accept().catch(() => {}));
});


/** Choisit un outil par la barre quand son bouton est montré, sinon par `travauxOutils` (les familles Formes et Lignes). */
const choisir = (page, id) => page.evaluate((id) => { window.travauxOutils.setOutilActif(id); }, id);
const objets = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.contenu().objets);
const pris = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.selection().map((o) => o.id));
async function toucher(page, x, y) {
    const r = await page.locator(SCENE).boundingBox();
    await page.mouse.move(r.x + x, r.y + y);
    await page.mouse.down();
    await page.mouse.up();
}

/** Un glisser à la souris d'un point de la scène à un autre, en plusieurs pas. */
async function glisser(page, de, vers) {
    const r = await page.locator(SCENE).boundingBox();
    await page.mouse.move(r.x + de[0], r.y + de[1]);
    await page.mouse.down();
    await page.mouse.move(r.x + (de[0] + vers[0]) / 2, r.y + (de[1] + vers[1]) / 2, { steps: 3 });
    await page.mouse.move(r.x + vers[0], r.y + vers[1], { steps: 3 });
    await page.mouse.up();
}
const parId = async (page, id) => (await objets(page)).find((o) => o.id === id);
const annuler = (page) => page.evaluate(() => window.travauxAnnotation.annuler());
const retablir = (page) => page.evaluate(() => window.travauxAnnotation.retablir());

async function tableauNeuf(page) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await demarrer(page);
    await ouvrirLOutil(page);
    const id = await nouveauTableau(page);
    return { id, erreurs };
}

test.describe('tableau blanc · poser des objets', () => {
    test('⭐ la barre d\'un tableau montre toute la barre d\'Annoter, le Polygone compris ; Dupliquer et Supprimer attendent une sélection', async ({ page }) => {
        await tableauNeuf(page);
        for (const sel of ['[data-outil="selection"]', '[data-outil="texte"]', '#travaux-barre2-ecrire', '[data-outil="gomme"]', '#travaux-btn-dupliquer', '#travaux-btn-supprimer']) {
            await expect(page.locator(CADRE + ' .barre2-outils ' + sel).first(), sel).toBeVisible();
        }
        expect(await page.locator(CADRE + ' [data-famille]').count(), 'les familles Formes et Lignes').toBeGreaterThanOrEqual(2);
        await expect(page.locator(CADRE + ' #travaux-btn-supprimer').first()).toBeDisabled();
        await expect(page.locator(CADRE + ' #travaux-btn-dupliquer').first()).toBeDisabled();
        // Le Polygone se choisit à l'écran, dans le menu de la famille Formes (un toucher reprend la dernière forme, un second ouvre le choix).
        const formes = page.locator(CADRE + ' [data-famille="formes"]').first();
        const choix = page.locator(CADRE + ' [data-outil="polygone"]').first();
        await formes.click();
        if (!await choix.isVisible()) await formes.click();
        await choix.click();
        expect(await page.evaluate(() => window.travauxOutils.getOutilActif().id)).toBe('polygone');
    });

    test('⭐ formes, lignes, symbole, code et texte : posés, peints, écrits ; la page rechargée les rend identiques', async ({ page }) => {
        const { id, erreurs } = await tableauNeuf(page);
        const avantEncre = await encre(page, 2);
        await choisir(page, 'rectangle');
        await glisser(page, [100, 100], [300, 200]);
        await choisir(page, 'cercle');
        await glisser(page, [600, 100], [720, 220]);
        await page.evaluate(() => window.travauxOutils.setFlechePointes && window.travauxOutils.setFlechePointes('fin'));
        await choisir(page, 'fleche');
        await glisser(page, [350, 100], [550, 180]);
        await choisir(page, 'ondule');
        await glisser(page, [350, 250], [550, 250]);
        await choisir(page, 'pointille');
        await glisser(page, [350, 300], [550, 330]);
        await choisir(page, 'crochet');
        await toucher(page, 150, 300);
        await choisir(page, 'errfr_1');
        await toucher(page, 220, 300);
        await choisir(page, 'texte');
        await toucher(page, 300, 400);
        await expect(page.locator(SCENE + ' .tableau-zone-texte')).toBeFocused();
        await page.keyboard.type('Un texte au tableau');
        await choisir(page, 'selection');
        await toucher(page, 900, 450);   // un toucher dans le vide ferme la zone de saisie et garde le texte
        await expect(page.locator(SCENE + ' .tableau-zone-texte')).toHaveCount(0);

        const poses = await objets(page);
        expect(poses.map((o) => o.k + ':' + (o.type || ''))).toEqual(['forme:rectangle', 'forme:cercle', 'forme:fleche', 'forme:ondule', 'forme:pointille', 'forme:crochet', 'forme:errfr_1', 'texte:']);
        expect(poses[0]).toMatchObject({ x1: 100, y1: 100, x2: 300, y2: 200 });
        expect(poses[2].pointes).toBe('fin');
        expect(poses[5]).toMatchObject({ x1: 135, y1: 285, x2: 165, y2: 315 });
        expect(poses[5].icone, 'le symbole garde son signe').toBeTruthy();
        expect(poses[7]).toMatchObject({ text: 'Un texte au tableau', x: 300 });
        await expect.poll(() => encre(page, 2), 'les objets sont peints dans l\'encre').toBeGreaterThan(avantEncre + 2000);
        const peint = await encre(page, 2);

        await attendreEnregistre(page);
        expect((await base(page)).contenus[id].objets).toEqual(poses);
        await recharger(page);
        await ouvrirLOutil(page);
        await expect.poll(async () => { const o = await ouvert(page); return o ? o.objets : 0; }).toBe(8);
        expect(await objets(page)).toEqual(poses);
        await expect.poll(() => encre(page, 2)).toBe(peint);
        // « Tout voir » compte les objets : rien ne reste hors de la fenêtre.
        await page.locator('[data-action="modelisation.tableauToutVoir"]').click();
        const vue = (await ouvert(page)).vue;
        expect(vue.x).toBeLessThan(100);
        expect(vue.x + 1071 / vue.z).toBeGreaterThan(720);
        expect(erreurs).toEqual([]);
    });

    test('une forme glissée de moins de six unités n\'est pas posée ; un glisser avec un code ne pose rien', async ({ page }) => {
        await tableauNeuf(page);
        await choisir(page, 'rectangle');
        await glisser(page, [100, 100], [104, 103]);   // cinq unités : un glisser, trop court pour une forme
        await toucher(page, 200, 200);
        await choisir(page, 'errfr_2');
        await glisser(page, [300, 300], [380, 300]);
        expect(await objets(page)).toEqual([]);
        await toucher(page, 300, 300);
        expect((await objets(page)).map((o) => o.type)).toEqual(['errfr_2']);
    });

    test('⭐ un tampon de la palette se pose d\'un toucher, à sa taille et dans la teinte de sa catégorie', async ({ page }) => {
        await tableauNeuf(page);
        const tampon = await page.evaluate(async () => {
            await window.travauxOutils.attendreChargementAutocollants();
            const tous = window.travauxOutils.obtenirAutocollants();
            const a = (Array.isArray(tous) ? tous : Object.values(tous)).find((t) => t && t.id && !t.texteTampon);
            window.travauxOutils.setAutocollantActif(a.id);
            return a.id;
        });
        // Ouverte en file://, la page ne laisse pas relire un canevas où une image est peinte : on compte
        // plutôt les images peintes dans la couche de l'encre.
        await page.evaluate(() => {
            const c = document.querySelector('#model-tableau-scene .tableau-couche-encre');
            const ctx = c.getContext('2d'); const vrai = ctx.drawImage.bind(ctx);
            window.__imagesPeintes = 0;
            ctx.drawImage = function() { window.__imagesPeintes++; return vrai.apply(null, arguments); };
        });
        await toucher(page, 400, 300);
        const pose = (await objets(page))[0];
        expect(pose).toMatchObject({ k: 'tampon', autocollantId: tampon, width: 40 });
        expect(pose.x + pose.width / 2).toBeCloseTo(400, 0);
        expect(pose.y + pose.height / 2).toBeCloseTo(300, 0);
        await expect.poll(() => page.evaluate(() => window.__imagesPeintes), 'le tampon est peint dans l\'encre').toBeGreaterThan(0);
    });

    test('⭐ par les palettes Codes et Tampons de la barre du haut : un code puis un tampon choisis à l\'écran se posent d\'un toucher', async ({ page }) => {
        const { erreurs } = await tableauNeuf(page);
        await page.locator(CADRE + ' [data-bascule-palette="codes"]').first().click();
        await page.locator('.travaux-errfr-item[data-param="errfr_2"]').first().click();
        await toucher(page, 200, 200);
        await page.locator(CADRE + ' [data-bascule-palette="tampons"]').first().click();
        const tuile = page.locator('.travaux-autocollant-item[data-param]').first();
        const idTampon = await tuile.getAttribute('data-param');
        await tuile.click();
        await toucher(page, 300, 300);
        await toucher(page, 420, 300);   // le tampon reste en main : un deuxième toucher en pose un deuxième
        const poses = await objets(page);
        expect(poses.map((o) => o.type || o.autocollantId)).toEqual(['errfr_2', idTampon, idTampon]);
        // Reprendre le Stylo rend la main au trait : plus aucun tampon ne se pose.
        await page.locator('#travaux-barre2-ecrire').click();
        await tracer(page, ligne(100, 400, 300, 400));
        expect((await objets(page)).map((o) => o.k)).toEqual(['forme', 'tampon', 'tampon', 'trait']);
        // Ouverte en file://, la page ne peut pas fabriquer le curseur d'un tampon (code d'Annoter, canevas relu ; Safari dit « insecure ») :
        // ce refus-là n'existe pas en ligne et n'est pas du lot.
        expect(erreurs.filter((e) => !/Tainted canvases|SecurityError: The operation is insecure/.test(e))).toEqual([]);
    });

    test('au toucher : un doigt pose un code quand « Écrire au doigt » est allumé ; éteint, il déplace le tableau', async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'les contacts tactiles fabriqués ne sont joués que sous Chromium');
        await tableauNeuf(page);
        await choisir(page, 'errfr_3');
        const doigt = (type, x, y) => page.evaluate(([type, x, y]) => {
            const s = document.getElementById('model-tableau-scene'); const r = s.getBoundingClientRect();
            (type === 'pointerdown' ? s : window).dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 31, pointerType: 'touch', isPrimary: true, clientX: r.left + x, clientY: r.top + y, buttons: type === 'pointerup' ? 0 : 1 }));
        }, [type, x, y]);
        await doigt('pointerdown', 300, 200); await doigt('pointerup', 300, 200);
        expect((await objets(page)).map((o) => o.type)).toEqual(['errfr_3']);
        await page.evaluate(() => window.modelisation.tableauOuvert().moteur.definirEcrireAuDoigt(false));
        await doigt('pointerdown', 500, 300); await doigt('pointermove', 450, 300); await doigt('pointerup', 450, 300);
        expect((await objets(page)).length, 'aucun code de plus').toBe(1);
        expect((await ouvert(page)).vue.x).toBeGreaterThan(40);
    });
});

test.describe('tableau blanc · le Polygone, sommet par sommet', () => {
    const poly = async (page, points) => { for (const [x, y] of points) await toucher(page, x, y); };
    const boutonAnnuler = (page) => page.locator(CADRE + ' #travaux-btn-undo').first();
    const contact = (page, type, source, id, x, y) => page.evaluate(([type, source, id, x, y]) => {
        const s = document.getElementById('model-tableau-scene'); const r = s.getBoundingClientRect();
        (type === 'pointerdown' ? s : window).dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: source, isPrimary: true, clientX: r.left + x, clientY: r.top + y, pressure: type === 'pointerup' ? 0 : 0.5, buttons: type === 'pointerup' ? 0 : 1 }));
    }, [type, source, id, x, y]);

    test('⭐ un toucher par sommet, le premier ferme : posé, écrit, rendu identique ; Annuler le retire d\'un coup', async ({ page }) => {
        const { id, erreurs } = await tableauNeuf(page);
        await choisir(page, 'polygone');
        await poly(page, [[200, 200], [400, 200]]);
        await toucher(page, 203, 203);   // deux sommets : le premier ne ferme rien
        expect(await objets(page)).toEqual([]);
        await toucher(page, 300, 350);
        const avant = await encre(page, 2);
        await toucher(page, 206, 204);
        const [p] = await objets(page);
        expect(p).toMatchObject({ k: 'forme', type: 'polygone', x1: 200, y1: 200, x2: 400, y2: 350, sommets: [{ x: 200, y: 200 }, { x: 400, y: 200 }, { x: 300, y: 350 }] });
        await expect.poll(() => encre(page, 2)).toBeGreaterThan(avant + 500);
        await attendreEnregistre(page);
        expect((await base(page)).contenus[id].objets).toEqual([p]);
        await annuler(page);
        expect(await objets(page)).toEqual([]);
        await retablir(page);
        expect(await objets(page)).toEqual([p]);
        await recharger(page);
        await ouvrirLOutil(page);
        await expect.poll(async () => { const o = await ouvert(page); return o ? o.objets : 0; }).toBe(1);
        expect(await objets(page)).toEqual([p]);
        expect(erreurs).toEqual([]);
    });

    test('⭐ Annuler retire le dernier sommet, pas l\'objet d\'avant ; Échap et un autre outil abandonnent le tracé', async ({ page }) => {
        await tableauNeuf(page);
        await expect(boutonAnnuler(page)).toBeDisabled();
        await choisir(page, 'polygone');
        await toucher(page, 200, 200);
        await expect(boutonAnnuler(page)).toBeEnabled();
        await boutonAnnuler(page).click();
        await expect(boutonAnnuler(page)).toBeDisabled();
        await poly(page, [[200, 200], [400, 200], [400, 400], [600, 400]]);
        await annuler(page);
        await toucher(page, 200, 200);
        expect((await objets(page))[0].sommets.length).toBe(3);
        for (const quitter of [() => page.keyboard.press('Escape'), () => choisir(page, 'stylo')]) {
            await choisir(page, 'polygone');
            await poly(page, [[600, 100], [700, 100], [700, 200]]);
            await quitter();
            await choisir(page, 'polygone');
            await toucher(page, 600, 100);   // rien à fermer : c'est un premier sommet
            expect((await objets(page)).length).toBe(1);
            await page.keyboard.press('Escape');
        }
    });

    test('⭐ pris, il se déplace et s\'agrandit avec ses sommets', async ({ page }) => {
        await tableauNeuf(page);
        await choisir(page, 'polygone');
        await poly(page, [[200, 200], [400, 200], [300, 300], [200, 200]]);
        await choisir(page, 'selection');
        await toucher(page, 300, 200);
        await glisser(page, [300, 220], [350, 240]);
        expect((await objets(page))[0].sommets).toEqual([{ x: 250, y: 220 }, { x: 450, y: 220 }, { x: 350, y: 320 }]);
        await glisser(page, [450, 320], [650, 420]);
        const [p] = await objets(page);
        expect(p.sommets).toEqual([{ x: 250, y: 220 }, { x: 650, y: 220 }, { x: 450, y: 420 }]);
        expect(p).toMatchObject({ x1: 250, y1: 220, x2: 650, y2: 420 });
    });

    for (const source of ['pen', 'touch']) {
        test('⭐ ' + (source === 'pen' ? 'au Pencil' : 'au doigt') + ', contacts qui tremblent : la forme se ferme ; deux doigts déplacent le tableau entre deux sommets sans perdre le tracé', async ({ page, browserName }) => {
            test.skip(browserName !== 'chromium', 'les contacts fabriqués ne sont joués que sous Chromium');
            await tableauNeuf(page);
            await choisir(page, 'polygone');
            const tremble = async (x, y) => {
                await contact(page, 'pointerdown', source, 41, x, y);
                await contact(page, 'pointermove', source, 41, x + 7, y + 6);
                await contact(page, 'pointerup', source, 41, x + 7, y + 6);
            };
            await tremble(200, 200);
            await tremble(400, 200);
            await contact(page, 'pointerdown', 'touch', 51, 500, 300);
            await contact(page, 'pointerdown', 'touch', 52, 600, 300);
            await contact(page, 'pointermove', 'touch', 51, 600, 300);
            await contact(page, 'pointermove', 'touch', 52, 700, 300);
            await contact(page, 'pointerup', 'touch', 51, 600, 300);
            await contact(page, 'pointerup', 'touch', 52, 700, 300);
            expect((await ouvert(page)).vue.x).toBeCloseTo(-100, 0);
            await tremble(400, 400);
            await tremble(310, 200);
            const poses = await objets(page);
            expect(poses.map((o) => o.type)).toEqual(['polygone']);
            expect(poses[0].sommets).toEqual([{ x: 200, y: 200 }, { x: 400, y: 200 }, { x: 300, y: 400 }]);
        });
    }

    test('⭐ commencé sur une image, il lui est attaché et la suit', async ({ page }) => {
        await tableauNeuf(page);
        await page.evaluate(() => { const m = window.modelisation.tableauOuvert().moteur; m.contenu().objets.push({ id: 'IMG', k: 'image', img: 'absente', x: 100, y: 100, l: 300, r: 1 }); });
        await choisir(page, 'polygone');
        await poly(page, [[150, 150], [250, 150], [600, 300], [150, 150]]);
        const p = (await objets(page))[1];
        expect(p).toMatchObject({ sur: 'IMG', sl: 300, sommets: [{ x: 50, y: 50 }, { x: 150, y: 50 }, { x: 500, y: 200 }] });
    });
});

test.describe('tableau blanc · prendre, déplacer, agrandir, dupliquer, supprimer', () => {
    async function troisObjets(page) {
        const t = await tableauNeuf(page);
        await choisir(page, 'rectangle');
        await glisser(page, [100, 100], [300, 200]);
        await choisir(page, 'fleche');
        await glisser(page, [400, 100], [600, 200]);
        await choisir(page, 'stylo');
        await tracer(page, ligne(100, 400, 300, 400));
        await choisir(page, 'selection');
        return Object.assign(t, { ids: (await objets(page)).map((o) => o.id) });
    }

    test('⭐ toucher prend l\'objet ; le glisser le déplace à son rang ; Annuler le remet, Rétablir le redéplace', async ({ page }) => {
        const { ids, erreurs } = await troisObjets(page);
        await toucher(page, 200, 100);   // le bord du rectangle
        expect(await pris(page)).toEqual([ids[0]]);
        await expect(page.locator(CADRE + ' #travaux-btn-supprimer').first()).toBeEnabled();
        await glisser(page, [200, 150], [260, 190]);
        expect(await parId(page, ids[0])).toMatchObject({ x1: 160, y1: 140, x2: 360, y2: 240 });
        expect((await objets(page)).map((o) => o.id), 'le rang est gardé').toEqual(ids);
        expect(await pris(page), 'il reste pris après le déplacement').toEqual([ids[0]]);
        await annuler(page);
        expect(await parId(page, ids[0])).toMatchObject({ x1: 100, y1: 100, x2: 300, y2: 200 });
        await retablir(page);
        expect(await parId(page, ids[0])).toMatchObject({ x1: 160, y1: 140 });
        // Un trait du stylo se prend et se déplace aussi.
        await glisser(page, [200, 400], [200, 460]);
        expect((await parId(page, ids[2])).p.slice(0, 2)).toEqual([100, 460]);
        // Toucher le vide lâche tout.
        await toucher(page, 900, 450);
        expect(await pris(page)).toEqual([]);
        await expect(page.locator(CADRE + ' #travaux-btn-supprimer').first()).toBeDisabled();
        expect(erreurs).toEqual([]);
    });

    test('⭐ un coin agrandit une forme ; un bout déplace celui d\'une ligne, sans toucher l\'autre', async ({ page }) => {
        const { ids } = await troisObjets(page);
        await toucher(page, 200, 150);
        await glisser(page, [300, 200], [400, 300]);   // le coin du bas à droite
        expect(await parId(page, ids[0])).toMatchObject({ x1: 100, y1: 100, x2: 400, y2: 300 });
        await toucher(page, 500, 150);                  // la flèche, par son milieu
        expect(await pris(page)).toEqual([ids[1]]);
        await glisser(page, [600, 200], [650, 120]);   // son bout
        expect(await parId(page, ids[1])).toMatchObject({ x1: 400, y1: 100, x2: 650, y2: 120 });
        await annuler(page);
        expect(await parId(page, ids[1])).toMatchObject({ x2: 600, y2: 200 });
    });

    test('⭐ glisser dans le vide prend tout ce que le rectangle croise ; Dupliquer copie à côté, Supprimer retire, les deux s\'annulent', async ({ page }) => {
        const { ids } = await troisObjets(page);
        await glisser(page, [60, 60], [640, 260]);
        expect((await pris(page)).sort()).toEqual([ids[0], ids[1]].sort());
        await page.locator(CADRE + ' #travaux-btn-dupliquer').first().click();
        let liste = await objets(page);
        expect(liste.length).toBe(5);
        expect(liste[3]).toMatchObject({ type: 'rectangle', x1: 116, y1: 116 });
        expect(liste[3].id).not.toBe(ids[0]);
        expect((await pris(page)).sort(), 'les copies sont prises').toEqual([liste[3].id, liste[4].id].sort());
        await page.locator(CADRE + ' #travaux-btn-supprimer').first().click();
        expect((await objets(page)).map((o) => o.id)).toEqual(ids);
        expect(await pris(page)).toEqual([]);
        await annuler(page);
        expect((await objets(page)).length).toBe(5);
        await annuler(page);
        expect((await objets(page)).map((o) => o.id)).toEqual(ids);
        // Au clavier : Suppr retire ce qui est pris.
        await toucher(page, 200, 400);
        expect(await pris(page)).toEqual([ids[2]]);
        await page.keyboard.press('Delete');
        expect((await objets(page)).map((o) => o.id)).toEqual([ids[0], ids[1]]);
    });

    test('la couleur et l\'épaisseur de la barre s\'appliquent à ce qui est pris, en un geste annulable', async ({ page }) => {
        const { ids } = await troisObjets(page);
        await toucher(page, 200, 100);
        await page.evaluate(() => window.travauxOutils.setCouleurActive('#c0392b'));
        expect((await parId(page, ids[0])).color).toBe('#c0392b');
        await page.evaluate(() => window.travauxOutils.setEpaisseurActive(6));
        expect((await parId(page, ids[0])).lineWidth).toBe(6);
        expect((await parId(page, ids[1])).color, 'ce qui n\'est pas pris ne change pas').not.toBe('#c0392b');
        await annuler(page); await annuler(page);
        expect(await parId(page, ids[0])).toMatchObject({ lineWidth: 2 });
        expect((await parId(page, ids[0])).color).not.toBe('#c0392b');
    });

    test('⭐ agrandi et déplacé, le tableau prend et déplace au bon endroit ; le cadre de ce qui est pris suit la vue', async ({ page }) => {
        const { ids } = await troisObjets(page);
        await page.locator('[data-action="modelisation.tableauZoomPlus"]').click();
        await page.locator('[data-action="modelisation.tableauZoomPlus"]').click();
        const v = (await ouvert(page)).vue;
        expect(v.z).toBeGreaterThan(1.2);
        const ecran = (x, y) => [(x - v.x) * v.z, (y - v.y) * v.z];
        await toucher(page, ...ecran(250, 200));   // le bord du bas du rectangle
        expect(await pris(page)).toEqual([ids[0]]);
        const de = ecran(250, 200), vers = [de[0] + 50 * v.z, de[1]];
        await glisser(page, de, vers);
        expect((await parId(page, ids[0])).x1).toBeCloseTo(150, 0);
        // Le cadre est peint sur la couche du dessus, autour de l'objet tel qu'on le voit, à la peinture qui suit le geste.
        const cadre = () => page.evaluate(([x, y]) => {
            const c = document.querySelector('#model-tableau-scene .tableau-couche-vif');
            const k = c.width / c.getBoundingClientRect().width;
            const d = c.getContext('2d').getImageData(Math.round((x - 6) * k), Math.round((y - 6) * k), 12 * k, 12 * k).data;
            let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
            return n;
        }, ecran(350, 200));
        await expect.poll(cadre, 'une poignée au coin du rectangle déplacé').toBeGreaterThan(20);
    });

    test('⭐ trimestre clos : rien ne se pose, ne se prend ni ne se supprime', async ({ page }) => {
        const fiche = { id: 'TB_CLOS', nom: 'Tableau de l\'automne', fond: 'uni', groupeCoursId: 'GC_AUT', dateCreation: '2026-10-01T12:00:00Z', dateModification: '2026-10-01T12:00:00Z' };
        const contenu = { version: 1, objets: [{ id: 'f1', k: 'forme', type: 'rectangle', color: '#111111', lineWidth: 2, x1: 100, y1: 100, x2: 300, y2: 200 }] };
        await demarrer(page, {
            trimestres: [Object.assign({}, TRIMESTRES[0], { archive: true, actif: true }), Object.assign({}, TRIMESTRES[1], { actif: false })],
            trimestreActif: 'a2026', cours: COURS,
            a2026_groupesCours: [{ id: 'GC_AUT', coursId: 'C_BANC_1', groupeNum: '00009', trimestreId: 'a2026', actif: true }],
            a2026_tableauxBlancs: [fiche], a2026_tableauBlanc_TB_CLOS: contenu
        });
        expect(await page.evaluate(() => window.estTrimestreArchive()), 'le banc est bien dans un trimestre clos').toBe(true);
        await ouvrirLOutil(page);
        await page.locator('#model-btn-tableaux').click();
        await page.locator('#model-tableaux-dropdown [data-action="modelisation.ouvrirTableau"]').click();
        await expect.poll(async () => { const o = await ouvert(page); return o ? o.objets : 0; }).toBe(1);
        await choisir(page, 'selection');
        await glisser(page, [200, 100], [260, 190]);
        expect(await pris(page), 'rien ne se prend').toEqual([]);
        await choisir(page, 'errfr_1');
        await toucher(page, 500, 300);
        await choisir(page, 'texte');
        await toucher(page, 500, 400);
        await expect(page.locator(SCENE + ' .tableau-zone-texte')).toHaveCount(0);
        await choisir(page, 'rectangle');
        await glisser(page, [500, 100], [600, 200]);
        expect(await objets(page)).toEqual(contenu.objets);
    });
});

test.describe('tableau blanc · le texte', () => {
    test('⭐ toucher un texte avec l\'outil Texte le rouvre ; le changer se défait ; le vider le retire', async ({ page }) => {
        await tableauNeuf(page);
        await choisir(page, 'texte');
        await toucher(page, 300, 300);
        await page.keyboard.type('Premier jet');
        await page.keyboard.press('Escape');
        const [texte] = await objets(page);
        expect(texte.text).toBe('Premier jet');
        await toucher(page, 320, 300);
        await expect(page.locator(SCENE + ' .tableau-zone-texte')).toHaveValue('Premier jet');
        // Pas la touche « End » : sur Mac, elle fait défiler la page jusqu'en bas et le toucher suivant tombe à côté.
        await page.locator(SCENE + ' .tableau-zone-texte').evaluate((z) => z.setSelectionRange(z.value.length, z.value.length));
        await page.keyboard.type(', revu');
        await page.keyboard.press('Escape');
        expect((await objets(page)).map((o) => [o.id, o.text])).toEqual([[texte.id, 'Premier jet, revu']]);
        await annuler(page);
        expect((await objets(page))[0].text).toBe('Premier jet');
        await toucher(page, 320, 300);
        await page.locator(SCENE + ' .tableau-zone-texte').fill('');
        await page.keyboard.press('Escape');
        expect(await objets(page)).toEqual([]);
        await annuler(page);
        expect((await objets(page))[0].text).toBe('Premier jet');
        // Une zone ouverte puis laissée vide ne pose rien.
        await toucher(page, 700, 450);
        await page.keyboard.press('Escape');
        expect((await objets(page)).length).toBe(1);
    });

    test('⭐ quitter l\'outil en pleine saisie garde le texte et l\'écrit ; Suppr dans la zone n\'efface pas ce qui est pris', async ({ page }) => {
        const { id } = await tableauNeuf(page);
        await choisir(page, 'rectangle');
        await glisser(page, [100, 100], [200, 180]);
        await choisir(page, 'selection');
        await toucher(page, 150, 100);
        await choisir(page, 'texte');
        await toucher(page, 400, 300);
        await page.keyboard.type('abc');
        await page.keyboard.press('Backspace');
        expect((await objets(page)).length, 'le rectangle pris est toujours là').toBe(1);
        await page.evaluate(() => { afficherSection('accueil'); });
        await page.evaluate(() => db.flush());
        await expect.poll(async () => ((await base(page)).contenus[id].objets || []).map((o) => o.text || o.type)).toEqual(['rectangle', 'ab']);
    });

    test('agrandi à 200 %, la zone de saisie a la taille du texte qu\'elle pose, au point touché', async ({ page }) => {
        await tableauNeuf(page);
        await page.evaluate(() => { const m = window.modelisation.tableauOuvert().moteur; m.zoomer(2); });
        const v = (await ouvert(page)).vue;
        await choisir(page, 'texte');
        await toucher(page, 400, 300);
        const zone = page.locator(SCENE + ' .tableau-zone-texte');
        const taille = await zone.evaluate((z) => parseFloat(getComputedStyle(z).fontSize));
        const attendue = await page.evaluate(() => window.travauxOutils.getTailleTexte() || 14);
        expect(taille).toBeCloseTo(attendue * v.z, 0);
        await page.keyboard.type('Zoom');
        await page.keyboard.press('Escape');
        const [t] = await objets(page);
        expect(t.fontSize).toBe(attendue);
        expect(t.x).toBeCloseTo(v.x + 400 / v.z, 0);
    });
});

test.describe('tableau blanc · retours de l\'essai iPad du 28 déc.', () => {
    /** Un contact de stylet ou de doigt fabriqué, comme l'iPad en envoie : il tremble de quelques pixels avant de se lever. */
    const contact = (page, type, source, x, y) => page.evaluate(([type, source, x, y]) => {
        const s = document.getElementById('model-tableau-scene'); const r = s.getBoundingClientRect();
        (type === 'pointerdown' ? s : window).dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 41, pointerType: source, isPrimary: true, clientX: r.left + x, clientY: r.top + y, pressure: type === 'pointerup' ? 0 : 0.5, buttons: type === 'pointerup' ? 0 : 1 }));
    }, [type, source, x, y]);
    async function toucherEnTremblant(page, source, x, y) {
        await contact(page, 'pointerdown', source, x, y);
        await contact(page, 'pointermove', source, x + 5, y + 4);
        await contact(page, 'pointermove', source, x + 7, y + 6);
        await contact(page, 'pointerup', source, x + 7, y + 6);
    }

    for (const source of ['pen', 'touch']) {
        test('⭐ Texte, ' + (source === 'pen' ? 'au Pencil' : 'au doigt') + ' : un contact qui tremble ouvre la zone de saisie, et elle reste si le curseur lui échappe', async ({ page, browserName }) => {
            test.skip(browserName !== 'chromium', 'les contacts fabriqués ne sont joués que sous Chromium');
            await tableauNeuf(page);
            await choisir(page, 'texte');
            await toucherEnTremblant(page, source, 300, 300);
            const zone = page.locator(SCENE + ' .tableau-zone-texte');
            await expect(zone).toHaveCount(1);
            // Sur l'iPad, la zone perd le curseur sitôt ouverte : vide, elle ne doit pas disparaître pour autant.
            await zone.evaluate((z) => z.blur());
            await expect(zone).toHaveCount(1);
            await zone.click();
            await page.keyboard.type('Écrit sur l\'iPad');
            // Reprendre un autre outil garde ce qui est écrit.
            await choisir(page, 'stylo');
            await expect(zone).toHaveCount(0);
            expect((await objets(page)).map((o) => o.text)).toEqual(['Écrit sur l\'iPad']);
        });
    }

    test('⭐ un code et un tampon se posent aussi d\'un contact qui tremble ; un vrai glisser n\'en pose toujours pas', async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'les contacts fabriqués ne sont joués que sous Chromium');
        await tableauNeuf(page);
        await choisir(page, 'errfr_1');
        await toucherEnTremblant(page, 'pen', 200, 200);
        expect((await objets(page)).map((o) => o.type)).toEqual(['errfr_1']);
        await contact(page, 'pointerdown', 'pen', 400, 200);
        await contact(page, 'pointermove', 'pen', 430, 200);
        await contact(page, 'pointerup', 'pen', 430, 200);
        expect((await objets(page)).length, 'trente pixels : un glisser').toBe(1);
    });

    test('⭐ la Gomme montre son cercle là où elle passe, à la taille qui efface ; il part quand le contact se lève', async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'les contacts fabriqués ne sont joués que sous Chromium');
        await tableauNeuf(page);
        const vifAutourDe = (x, y) => page.evaluate(([x, y]) => {
            const c = document.querySelector('#model-tableau-scene .tableau-couche-vif');
            const k = c.width / c.getBoundingClientRect().width;
            const d = c.getContext('2d').getImageData(Math.round((x - 20) * k), Math.round((y - 20) * k), Math.round(40 * k), Math.round(40 * k)).data;
            let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
            return n / (k * k);
        }, [x, y]);
        await choisir(page, 'gomme');
        await contact(page, 'pointerdown', 'pen', 300, 300);
        await contact(page, 'pointermove', 'pen', 420, 300);
        // Un disque de 12 px de rayon : environ 450 px² ; rien n'est resté au point de départ.
        await expect.poll(() => vifAutourDe(420, 300)).toBeGreaterThan(350);
        expect(await vifAutourDe(420, 300)).toBeLessThan(700);
        expect(await vifAutourDe(300, 300)).toBe(0);
        await contact(page, 'pointerup', 'pen', 420, 300);
        await expect.poll(() => vifAutourDe(420, 300)).toBe(0);
    });
});

// Essai iPad de Grégoire, 28 déc., 16 h 06 : « Je ne suis pas capable de déplacer le curseur de texte dans le bloc, ni
// sélectionner des mots, ni redimensionner le bloc. »
test.describe('tableau blanc · le bloc de texte, au doigt', () => {
    test.use({ hasTouch: true });
    const ZONE = SCENE + ' .tableau-zone-texte';
    const COINS = SCENE + ' .tableau-coin-texte';

    async function ecrire(page, texte, x = 300, y = 300) {
        await choisir(page, 'texte');
        await toucher(page, x, y);
        await page.keyboard.type(texte);
    }
    /** Tire un coin de la zone de saisie : 'a-gauche.en-haut', 'a-droite.en-bas'… Le carré est au coin même du bloc. */
    async function tirer(page, coin, dx) {
        const b = await page.locator(ZONE).boundingBox();
        const x = b.x + (coin.includes('a-gauche') ? 0 : b.width), y = b.y + (coin.includes('en-haut') ? 0 : b.height);
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + dx / 2, y, { steps: 3 });
        await page.mouse.move(x + dx, y, { steps: 3 });
        await page.mouse.up();
    }

    test('⭐ un toucher dans le bloc y place le curseur ; la saisie reste ouverte, un mot peut être pris', async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'le toucher du banc est celui de Chromium');
        await tableauNeuf(page);
        await ecrire(page, 'un deux trois');
        const zone = page.locator(ZONE);
        const curseur = () => zone.evaluate((z) => [z.selectionStart, z.selectionEnd]);
        expect(await curseur()).toEqual([13, 13]);
        const b = await zone.boundingBox();
        await page.touchscreen.tap(b.x + 3, b.y + 8);
        await expect.poll(async () => (await curseur())[0]).toBeLessThan(3);
        await expect(zone).toHaveValue('un deux trois');
        // Le toucher et l'appui long ne sont annulés que HORS du bloc.
        const annules = await page.evaluate(() => ['touchstart', 'contextmenu'].map((type) => ['.tableau-zone-texte', 'canvas'].map((s) => {
            const e = new Event(type, { bubbles: true, cancelable: true });
            document.querySelector('#model-tableau-scene ' + s).dispatchEvent(e);
            return e.defaultPrevented;
        })));
        expect(annules).toEqual([[false, true], [false, true]]);
        expect(await zone.evaluate((z) => getComputedStyle(z).userSelect)).toBe('text');
        await zone.dblclick({ position: { x: 5, y: 8 } });
        expect(await zone.evaluate((z) => z.value.slice(z.selectionStart, z.selectionEnd).trim())).toBe('un');
    });

    test('⭐ un coin règle la largeur du bloc pendant la saisie : le texte s\'y replie, la largeur est gardée, Annuler la rend', async ({ page }) => {
        const { id } = await tableauNeuf(page);
        await ecrire(page, 'un deux trois quatre cinq six');
        const zone = page.locator(ZONE);
        const avant = await zone.boundingBox();
        await expect(page.locator(COINS)).toHaveCount(4);
        await tirer(page, 'a-droite.en-bas', -(avant.width - 80));
        const apres = await zone.boundingBox();
        expect(apres.width).toBeLessThan(90);
        expect(apres.height, 'le texte est sur plusieurs lignes').toBeGreaterThan(50);   // une ligne : 46 px (la hauteur minimale au doigt)
        expect(await zone.evaluate((z) => document.activeElement === z), 'le curseur et le clavier restent').toBe(true);
        await page.keyboard.press('Escape');
        await expect(page.locator(COINS)).toHaveCount(0);
        const [t] = await objets(page);
        expect(Math.abs(t.width - 80)).toBeLessThan(6);

        // Rouvert, puis élargi : même texte, nouvelle largeur ; Annuler rend l'ancienne.
        await toucher(page, 310, 298);
        await tirer(page, 'a-droite.en-haut', 100);
        await page.keyboard.press('Escape');
        expect(Math.abs((await objets(page))[0].width - t.width - 100)).toBeLessThan(3);
        await annuler(page);
        expect((await objets(page))[0].width).toBe(t.width);
        // Un coin de gauche : le bord droit reste en place, le bloc commence plus à gauche.
        await toucher(page, 310, 298);
        await tirer(page, 'a-gauche.en-bas', -60);
        await page.keyboard.press('Escape');
        const [g] = await objets(page);
        expect(Math.abs(g.x - (t.x - 60))).toBeLessThan(3);
        expect(Math.abs((g.x + g.width) - (t.x + t.width))).toBeLessThan(3);
        await annuler(page);
        expect((await objets(page))[0]).toEqual(t);
        await attendreEnregistre(page);
        expect((await base(page)).contenus[id].objets[0].width).toBe(t.width);
    });

    test('⭐ avec Sélection, les quatre coins règlent la largeur sans changer les lettres ; rouvrir un texte pris ôte son cadre', async ({ page }) => {
        await tableauNeuf(page);
        await ecrire(page, 'un deux trois quatre cinq six');
        await page.keyboard.press('Escape');
        const [t] = await objets(page);
        const boite = () => page.evaluate(() => { const o = window.modelisation.tableauOuvert().moteur.contenu().objets[0]; const m = document.createElement('canvas').getContext('2d'); m.font = o.fontSize + 'px sans-serif'; const lignes = o.width ? window.annotationDessin.couperLigne(m, o.text, o.width).length : 1; return [o.x, o.y - o.fontSize, o.x + (o.width || m.measureText(o.text).width), o.y - o.fontSize + lignes * o.fontSize * 1.3]; });
        await choisir(page, 'selection');
        await toucher(page, 320, 300);
        expect(await pris(page)).toEqual([t.id]);
        let b = await boite();
        await glisser(page, [b[2], b[3]], [t.x + 90, b[3] + 30]);
        const [r] = await objets(page);
        expect(Math.abs(r.width - 90)).toBeLessThan(4);
        expect([r.fontSize, r.x, r.y, r.text], 'tirer vers le bas ne grossit rien').toEqual([t.fontSize, t.x, t.y, t.text]);
        // Un coin de gauche : le bord droit ne bouge pas.
        b = await boite();
        await glisser(page, [b[0], b[1]], [b[0] - 50, b[1]]);
        const [g] = await objets(page);
        expect(Math.abs(g.x - (r.x - 50))).toBeLessThan(4);
        expect(Math.abs((g.x + g.width) - (r.x + r.width))).toBeLessThan(1);
        // Tiré au-delà du bord opposé : le bloc garde quarante pixels.
        b = await boite();
        await glisser(page, [b[2], b[1]], [b[0] - 200, b[1]]);
        expect((await objets(page))[0].width).toBe(40);
        await choisir(page, 'texte');
        await toucher(page, 310, 298);
        await expect(page.locator(ZONE)).toHaveCount(1);
        expect(await pris(page)).toEqual([]);
    });
});

test.describe('tableau blanc · ce qui ne doit pas se perdre', () => {
    test('⭐ un objet d\'un type à venir reste dans le tableau, à son rang, après un déplacement, une suppression et un rechargement', async ({ page }) => {
        const { id, erreurs } = await tableauNeuf(page);
        await page.evaluate(async (id) => {
            await window.TableauBlancTableaux.enregistrerContenu('h2027', id, { version: 1, objets: [
                { id: 'f1', k: 'forme', type: 'rectangle', color: '#111111', lineWidth: 2, x1: 100, y1: 100, x2: 300, y2: 200 },
                { id: 'v1', k: 'video', src: 'film-du-lot-C', x: 100, y: 100, width: 400, height: 300 },
                { id: 'f2', k: 'forme', type: 'ligne', color: '#111111', lineWidth: 2, x1: 400, y1: 100, x2: 600, y2: 200 }] });
        }, id);
        await recharger(page);
        await ouvrirLOutil(page);
        await expect.poll(async () => { const o = await ouvert(page); return o ? o.objets : 0; }).toBe(3);
        await choisir(page, 'selection');
        // Ni le rectangle de sélection ni le toucher ne prennent ce que le tableau ne sait pas dessiner.
        await glisser(page, [50, 50], [650, 420]);
        expect((await pris(page)).sort()).toEqual(['f1', 'f2']);
        await toucher(page, 250, 300);   // dans la vidéo, hors des deux formes
        expect(await pris(page)).toEqual([]);
        await page.evaluate(() => {
            window.__s = [];
            const t = () => Math.round(performance.now());
            const sc = document.querySelector('#model-tableau-scene');
            const etat = () => { const r = sc.getBoundingClientRect(), m = window.modelisation.tableauOuvert().moteur, f = m.fenetre(); return 'scene ' + [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(',') + ' vue ' + [f.x, f.y, f.z].map((v) => Math.round(v * 100) / 100).join(',') + ' pris[' + m.selection().map((o) => o.id).join('+') + '] deplacement=' + sc.classList.contains('tableau-en-deplacement') + ' geste=' + m.gesteEnCours(); };
            let avant = 0;
            (function image() { const y = Math.round(sc.getBoundingClientRect().top * 10) / 10; if (y !== avant) { window.__s.push(t() + ' y=' + y); avant = y; } requestAnimationFrame(image); })();
            ['pointerdown', 'pointerup', 'keydown'].forEach((n) => { window.addEventListener(n, (e) => window.__s.push(t() + ' ' + n + ' AVANT ' + (e.clientX || '') + ',' + (e.clientY || '') + ' ' + etat()), true); window.addEventListener(n, () => window.__s.push(t() + ' ' + n + ' APRES ' + etat())); });
            ['animationstart', 'animationend', 'transitionstart'].forEach((n) => document.addEventListener(n, (e) => window.__s.push(t() + ' ' + n + ' ' + (e.animationName || e.propertyName) + ' sur ' + (e.target.id || String(e.target.className).slice(0, 40))), true));
            ['sectionAffichee', 'donnees-enregistrees', 'modeChanged'].forEach((n) => window.addEventListener(n, (e) => window.__s.push(t() + ' ' + n + ' ' + JSON.stringify(e.detail || '').slice(0, 80))));
        });
        await page.evaluate(() => { window.__j = []; ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'scroll', 'resize'].forEach((n) => window.addEventListener(n, (e) => { const r = document.querySelector('#model-tableau-scene').getBoundingClientRect(); window.__j.push([Math.round(performance.now()), n, e.clientX, e.clientY, e.buttons, Math.round(r.x * 10) / 10, Math.round(r.y * 10) / 10, window.modelisation.tableauOuvert().moteur.selection().map((o) => o.id).join('+')].join(' ')); }, true)); });
        await glisser(page, [200, 100], [220, 140]);
        if ((await objets(page))[0].x1 !== 120) console.log('SONDE 793 ROUGE\n' + (await page.evaluate(() => window.__j)).join('\n') + '\nPLACES\n' + (await page.evaluate(() => window.__s)).join('\n'));
        else if (process.env.SONDE_VERT) console.log('SONDE 793 vert\n' + (await page.evaluate(() => window.__j)).join('\n'));
        await toucher(page, 500, 150);
        if ((await pris(page)).join() !== 'f2') console.log('SONDE 793 ROUGE f2\nPLACES\n' + (await page.evaluate(() => window.__s)).join('\n'));
        await page.keyboard.press('Delete');
        await attendreEnregistre(page);
        const ecrits = (await base(page)).contenus[id].objets;
        expect(ecrits.map((o) => o.id)).toEqual(['f1', 'v1']);
        expect(ecrits[1]).toEqual({ id: 'v1', k: 'video', src: 'film-du-lot-C', x: 100, y: 100, width: 400, height: 300 });
        expect(ecrits[0].x1).toBe(120);
        expect(erreurs, 'le type inconnu ne fait tomber ni le dessin ni la sélection').toEqual([]);
    });
});

// BREAK-TESTS (28 déc. 2026, Chromium) — chaque protection retirée fait rougir l'essai nommé :
//   N1  la taille minimale d'une forme (`TAILLE_MIN`)                  → « une forme glissée de moins de six unités… »
//   N2  un glisser avec un code ne pose rien                           → même essai
//   N3  la copie décalée (`DECALAGE_COPIE`)                            → « glisser dans le vide prend tout… Dupliquer copie… »
//   N4  les copies prises après « Dupliquer »                          → même essai
//   N5  un texte vidé est retiré                                       → « toucher un texte… le rouvre… »
//   N6  une zone validée vide ne pose rien                             → même essai
//   N7  toucher un texte le rouvre                                     → même essai
//   N8  le bout d'une ligne se déplace seul                            → « un coin agrandit une forme ; un bout… »
//   N9  ce qui est déplacé reste pris                                  → « toucher prend l'objet… »
//   N10 le trimestre clos refuse aussi les objets                      → « trimestre clos : rien ne se pose… »
//   N11 une sorte inconnue ne se touche pas                            → « un objet d'un type à venir… »
//   N12 une sorte inconnue n'est pas prise par le rectangle            → même essai
//   N13 un contact qui tremble reste un toucher (`TOUCHER_MAX`)        → « Texte, au Pencil… », « un code et un tampon… »
//   N14 la zone de saisie vide survit à la perte du curseur            → « Texte, au Pencil… »
//   N15 le toucher et l'appui long restent au bloc de texte          → « un toucher dans le bloc y place le curseur… »
//   N16 la largeur tirée est gardée avec le texte                     → « un coin règle la largeur… pendant la saisie »
//   N17 la largeur minimale d'un bloc (`LARGEUR_TEXTE_MIN`)           → « avec Sélection, les quatre coins… »
//   N18 rouvrir un texte pris le lâche                                → même essai
//   N19 changer d'outil garde le texte en cours                        → « avec Sélection, les quatre coins… »
//   N20 le cercle de la Gomme                                          → « la Gomme montre son cercle… »
//   N21 le bord opposé reste en place (`blocTire`)                    → « un coin règle… », « avec Sélection, les quatre coins… »
