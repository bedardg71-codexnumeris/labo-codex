// Tableau blanc, lot B1 (28 déc. 2026) — LE TABLEAU VIDE, sur la vraie page et la vraie base.
// Avant ce lot, le tableau blanc n'ouvrait qu'un fichier à annoter. Il ouvre maintenant un tableau vide, sans bord :
// on y écrit au stylo et au surligneur, on gomme, on s'y déplace, et il est GARDÉ (une fiche dans la liste du
// trimestre, son contenu dans sa propre clé).
//
// Ce que ce banc juge :
//   1. écrire, quitter, recharger : le contenu est identique, à la même place ; « Tout voir » ;
//   2. les outils du lot, et seulement eux ; annuler, rétablir, la gomme, « Effacer le tableau » ;
//   3. le menu des tableaux : créer, renommer, dupliquer, supprimer ; les quatre fonds ;
//   4. deux groupes, deux trimestres : rien ne se mêle ;
//   5. l'écriture qui échoue : dite à l'écran, le contenu reste, le nouvel essai l'écrit ;
//   6. le trimestre clos : on ouvre, on se déplace, on n'écrit pas ;
//   7. le codex enregistré puis ouvert sur un appareil vide : les tableaux y sont, la place à l'écran n'y est pas ;
//   8. un document ouvert garde toute la barre d'Annoter.
// Les tableaux et leur réunion entre deux codex, l'archive d'un groupe et le fichier anonymisé sont jugés en Vitest
// (tests/unit/tableau-blanc-tableaux.test.js, sentinelle-1021, codex-data-anonyme.test.js).
//
// Break-tests joués le 28 déc. 2026 : dits à la fin du fichier.
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { fichiersEnBaseSousWebkit } from './harness/fichiers-en-base-webkit.js';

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
    await fichiersEnBaseSousWebkit(page);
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
    return (await ouvert(page)).id;
}

// Le Stylo est une famille, avec le Pointeur (29 déc. 2026) : son bouton prend le dernier des deux, le Stylo au départ.
const outil = (page, nom) => page.locator(CADRE + ' .barre2-outils ' + (nom === 'stylo' ? '#travaux-barre2-ecrire' : '[data-outil="' + nom + '"]')).first();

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

test.describe('tableau vide · écrire, quitter, retrouver', () => {
    test('⭐ un tableau écrit, la page rechargée : même contenu, même place ; « Tout voir » ramène ce qui est écrit', async ({ page }) => {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(String(e)));
        await demarrer(page);
        await ouvrirLOutil(page);
        const id = await nouveauTableau(page);
        await expect(page.locator('#model-nom-tableau')).toHaveText(/^Tableau du /);

        await outil(page, 'stylo').click();
        await tracer(page, ligne(200, 150, 500, 260));
        await tracer(page, ligne(300, 300, 620, 320));
        await attendreEnregistre(page);
        const avant = await base(page);
        expect(avant.fiches.map((f) => f.id)).toEqual([id]);
        expect(avant.fiches[0].groupeCoursId, 'S2 : le tableau appartient au groupe affiché').toBe('GC_A');
        expect(avant.contenus[id].objets.length).toBe(2);
        expect(avant.contenus[id].objets[0]).toMatchObject({ k: 'trait', o: 'stylo' });

        // Se déplacer (outil Position) puis agrandir : la place est gardée, hors de la base.
        await outil(page, 'position').click();
        await tracer(page, ligne(400, 300, 250, 200));
        await page.locator('[data-action="modelisation.tableauZoomPlus"]').click();
        const vueAvant = (await ouvert(page)).vue;
        expect(vueAvant.z).toBeCloseTo(1.25, 2);
        expect((await ouvert(page)).objets, 'se déplacer n\'écrit rien').toBe(2);

        // La place s'écrit en différé : on attend qu'elle y soit, pas un délai.
        await expect.poll(() => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('_codex_appareil_vuesTableauBlanc') || '{}')).map((v) => v && v.z)[0])).toBeCloseTo(1.25, 2);
        await recharger(page);
        await ouvrirLOutil(page);
        // Le dernier tableau ouvert se rouvre seul, à sa place.
        await expect.poll(async () => (await ouvert(page))?.id).toBe(id);
        const apres = await ouvert(page);
        expect(apres.objets).toBe(2);
        expect(apres.vue.z).toBeCloseTo(vueAvant.z, 2);
        expect(apres.vue.x).toBeCloseTo(vueAvant.x, 0);
        expect((await base(page)).contenus[id]).toEqual(avant.contenus[id]);
        await expect.poll(() => encre(page, 2), 'l\'encre est peinte à la réouverture').toBeGreaterThan(50);

        // S4 : la place et l'agrandissement sont une préférence de l'appareil, pas une donnée de la base.
        const places = await page.evaluate(() => ({
            appareil: Object.keys(JSON.parse(localStorage.getItem('_codex_appareil_vuesTableauBlanc') || '{}')),
            // Toute clé du stockage part dans le codex, sauf celles qui commencent par `_codex_` (js/codex.js).
            partiraient: db.keysSync().filter((k) => /vue/i.test(k) && /tableau/i.test(k) && k.indexOf('_codex_') !== 0)
        }));
        expect(places.appareil).toEqual(['h2027/' + id]);
        expect(places.partiraient).toEqual([]);

        // « Tout voir » : parti très loin, tout ce qui est écrit revient dans l'écran.
        await page.evaluate(() => { const m = window.modelisation.tableauOuvert().moteur; for (let i = 0; i < 6; i++) m.zoomer(1.25); });
        await page.locator('[data-action="modelisation.tableauToutVoir"]').click();
        const cadre = await page.evaluate(() => {
            const m = window.modelisation.tableauOuvert().moteur;
            const e = window.TableauBlancContenu.etendue(m.contenu().objets);
            const v = m.vue();
            const s = document.getElementById('model-tableau-scene').getBoundingClientRect();
            // `vue.x`, `vue.y` : le point du tableau au coin de l'écran ; écran = (tableau − vue) × agrandissement.
            return { g: (e[0] - v.x) * v.z, h: (e[1] - v.y) * v.z, d: (e[2] - v.x) * v.z, b: (e[3] - v.y) * v.z, l: s.width, t: s.height };
        });
        expect(cadre.g).toBeGreaterThanOrEqual(0);
        expect(cadre.h).toBeGreaterThanOrEqual(0);
        expect(cadre.d).toBeLessThanOrEqual(cadre.l);
        expect(cadre.b).toBeLessThanOrEqual(cadre.t);
        expect(erreurs).toEqual([]);
    });

    test('quitter l\'onglet en plein délai écrit le tableau tout de suite ; changer de groupe aussi', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const id = await nouveauTableau(page);
        await outil(page, 'stylo').click();
        await tracer(page, ligne(200, 150, 500, 260));
        expect((await ouvert(page)).aEnregistrer, 'l\'écriture est différée après la dernière touche').toBe(true);
        await page.evaluate(() => { afficherSection('tableau-bord'); });
        await page.evaluate(() => db.flush());
        expect((await base(page)).contenus[id].objets.length).toBe(1);

        await ouvrirLOutil(page);
        await expect.poll(async () => (await ouvert(page))?.id).toBe(id);
        await tracer(page, ligne(200, 300, 500, 360));
        await page.evaluate(async () => { await window.changerGroupeCoursActifV2('GC_B'); await db.flush(); });
        expect((await base(page)).contenus[id].objets.length, 'le trait écrit juste avant de changer de groupe est gardé').toBe(2);
        expect(await ouvert(page), 'le tableau du groupe A ne reste pas ouvert devant le groupe B').toBeNull();
    });
});

test.describe('tableau vide · les outils du lot', () => {
    test('la barre d\'un tableau montre les outils d\'Annoter dans leur ordre ; rien de ce qui ne vaut que pour un document', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        const visibles = await page.evaluate((cadre) => [...document.querySelectorAll(cadre + ' .barre2-outils button')]
            .filter((b) => b.getClientRects().length > 0 && !b.closest('.barre2-pop'))
            .map((b) => b.dataset.outil || b.dataset.famille || b.id), CADRE);
        // ↻ lot B2 (28 déc. 2026) : Sélection, Dupliquer, Supprimer, Texte, Formes et Lignes ont rejoint la barre.
        expect(visibles.filter((v) => ['position', 'selection', 'travaux-btn-dupliquer', 'travaux-btn-supprimer', 'gomme', 'travaux-btn-undo', 'travaux-btn-redo', 'ecrire', 'surligneur', 'texte'].includes(v)))
            .toEqual(['position', 'selection', 'travaux-btn-dupliquer', 'travaux-btn-supprimer', 'gomme', 'travaux-btn-undo', 'travaux-btn-redo', 'ecrire', 'surligneur', 'texte']);
        expect(visibles.slice(-5)).toEqual(['travaux-barre2-couleur', 'travaux-barre2-epaisseur', 'model-btn-doigt', 'travaux-btn-reglages-annotation', 'travaux-btn-detacher-barre']);
        // Fermées tant qu'on ne les demande pas : aucune palette de Codes ou de Tampons au-dessus d'un tableau neuf.
        expect(await page.locator(CADRE + ' #travaux-palette-erreurs-fr:visible, ' + CADRE + ' #travaux-palette-tampons:visible').count()).toBe(0);
        // Ce qui ne vaut que pour un document n'est pas montré : pages, zoom du document.
        expect(await page.locator('#model-toolbar .model-doc-seul button:visible').count()).toBe(0);
    });

    test('⭐ stylo, surligneur, gomme, annuler, rétablir, « Effacer le tableau »', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const id = await nouveauTableau(page);
        const undo = page.locator(CADRE + ' #travaux-btn-undo');
        const redo = page.locator(CADRE + ' #travaux-btn-redo');
        await expect(undo).toBeDisabled();

        await outil(page, 'stylo').click();
        await tracer(page, ligne(150, 150, 450, 150));
        await tracer(page, ligne(150, 250, 450, 250));
        await outil(page, 'surligneur').click();
        await tracer(page, ligne(150, 350, 450, 350));
        expect((await ouvert(page)).objets).toBe(3);
        await expect.poll(() => encre(page, 1), 'le surligneur a sa couche, sous l\'encre').toBeGreaterThan(50);
        const types = await page.evaluate(() => window.modelisation.tableauOuvert().moteur.contenu().objets.map((o) => o.o));
        expect(types).toEqual(['stylo', 'stylo', 'surligneur']);

        // La gomme passe en travers du premier trait : il part entier, les autres restent.
        await outil(page, 'gomme').click();
        await tracer(page, ligne(300, 120, 300, 180));
        expect((await ouvert(page)).objets).toBe(2);
        await undo.click();
        expect((await ouvert(page)).objets, 'annuler remet le trait gommé').toBe(3);
        expect(await page.evaluate(() => window.modelisation.tableauOuvert().moteur.contenu().objets.map((o) => o.o)), 'à son rang').toEqual(['stylo', 'stylo', 'surligneur']);
        await redo.click();
        expect((await ouvert(page)).objets).toBe(2);
        await undo.click();

        // Ctrl+Z défait le dernier trait écrit.
        await page.keyboard.press('Control+z');
        expect((await ouvert(page)).objets).toBe(2);
        await page.keyboard.press('Control+y');
        expect((await ouvert(page)).objets).toBe(3);

        // « Effacer le tableau » : au menu de la Gomme, avec la fenêtre de Luciole ; annulable.
        await outil(page, 'stylo').click();
        await outil(page, 'gomme').click();   // prend l'outil
        await outil(page, 'gomme').click();   // second toucher : son menu
        const effacer = page.locator(CADRE + ' #travaux-barre2-pop-gomme .annot-effacer');
        await expect(effacer).toHaveText('Effacer le tableau');
        await effacer.click();
        const fenetre = page.getByRole('dialog').filter({ hasText: 'Effacer tout ce qui est écrit sur ce tableau' });
        await expect(fenetre).toBeVisible();
        await fenetre.getByRole('button', { name: 'Effacer' }).click();
        await expect.poll(async () => (await ouvert(page)).objets).toBe(0);
        await expect.poll(() => encre(page, 2), 'l\'écran est vidé').toBe(0);
        await undo.click();
        expect((await ouvert(page)).objets).toBe(3);

        await attendreEnregistre(page);
        expect((await base(page)).contenus[id].objets.length).toBe(3);
    });

    // Vu par Grégoire sur l'iPad (28 déc. 2026) : des éclats blancs DANS les traits épais, surtout agrandis. Le contour
    // d'un trait était une seule forme qui se recoupait dans les courbes serrées.
    test('⭐ un trait épais qui revient sur lui-même et tourne serré est plein : aucun trou dans son épaisseur', async ({ page }) => {
        const p = [], boucle = [];
        for (let x = 200; x <= 500; x += 10) p.push(x, 300, 0.9);          // l'aller
        for (let x = 500; x >= 200; x -= 10) p.push(x, 306, 0.9);          // le retour, presque par-dessus
        for (let i = 0; i <= 60; i++) boucle.push(350 + Math.cos(i / 3) * 6, 420 + Math.sin(i / 3) * 6, 0.9);   // une boucle plus serrée que l'épaisseur
        await demarrer(page, Object.assign({}, ESPACE, {
            h2027_tableauxBlancs: [{ id: 'TB_PLEIN', nom: 'Tableau du banc', fond: 'vierge', dateCreation: '2026-12-28T10:00:00.000Z', dateModification: '2026-12-28T10:00:00.000Z', groupeCoursId: 'GC_A' }],
            h2027_tableauBlanc_TB_PLEIN: { version: 1, objets: [{ id: 'o1', k: 'trait', o: 'stylo', c: '#2563eb', e: 24, p }, { id: 'o2', k: 'trait', o: 'stylo', c: '#2563eb', e: 24, p: boucle }] }
        }));
        await ouvrirLOutil(page);
        await page.locator('#model-btn-tableaux').click();
        await page.locator('#model-tableaux-dropdown [data-action="modelisation.ouvrirTableau"]').click();
        await expect.poll(async () => (await ouvert(page))?.id).toBe('TB_PLEIN');
        await page.locator('[data-action="modelisation.tableauToutVoir"]').click();
        await expect.poll(() => encre(page, 2)).toBeGreaterThan(500);
        // Sur l'axe de l'aller-retour et au cœur de la boucle, chaque point du tableau est de l'encre.
        const sonder = () => page.evaluate(() => {
            const t = { vue: window.modelisation.tableauOuvert().moteur.vue() };
            const c = document.querySelector('#model-tableau-scene .tableau-couche-encre');
            const k = c.width / c.getBoundingClientRect().width;
            const x = c.getContext('2d');
            const points = [];
            for (let px = 230; px <= 470; px += 3) for (const py of [298, 303, 308]) points.push([px, py]);
            // Les deux bouts ronds de l'aller-retour (Grégoire, 8 h 25 : « particulièrement aux extrémités »).
            for (let dx = -6; dx <= 6; dx += 0.5) for (let dy = -6; dy <= 6; dy += 0.5) if (Math.hypot(dx, dy) <= 3) { points.push([200 + dx, 303 + dy]); points.push([489 + dx, 303 + dy]); }
            // Tout le disque que la boucle recouvre (rayon 6, demi-épaisseur d'environ 10) : sondé point par point.
            for (let dx = -9; dx <= 9; dx += 0.5) for (let dy = -9; dy <= 9; dy += 0.5) if (Math.hypot(dx, dy) <= 9) points.push([350 + dx, 420 + dy]);
            let vus = 0;
            const blancs = points.filter(([bx, by]) => {
                const ex = (bx - t.vue.x) * t.vue.z * k, ey = (by - t.vue.y) * t.vue.z * k;
                if (ex < 0 || ey < 0 || ex >= c.width || ey >= c.height) return false;
                vus++;
                return x.getImageData(Math.round(ex), Math.round(ey), 1, 1).data[3] < 250;
            });
            return { vus, blancs: blancs.length, ou: blancs.slice(0, 6).map((q) => q.map(Math.round).join(',')).join(' ') };
        });
        // « Tout voir » change la vue tout de suite, la toile à l'image suivante : on relit jusqu'à la peinture.
        let trous;
        await expect.poll(async () => { trous = await sonder(); return trous.blancs; }, { timeout: 3000 }).toBe(0).catch(() => {});
        expect(trous.vus, 'les points sondés sont à l\'écran').toBeGreaterThan(1000);
        expect(trous.blancs, 'points blancs dans l\'épaisseur du trait, en ' + trous.ou).toBe(0);
    });

    test('au toucher : deux doigts déplacent sans écrire ; « Écrire au doigt » éteint, un doigt seul déplace', async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'gestes tactiles envoyés par le protocole de Chromium');
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        await outil(page, 'stylo').click();
        const r = await page.locator(SCENE).boundingBox();
        const cdp = await page.context().newCDPSession(page);
        const toucher = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p, i) => ({ x: r.x + p[0], y: r.y + p[1], id: i + 1 })) });

        // Un doigt seul, « Écrire au doigt » allumé (aucun stylet vu) : il écrit.
        await expect(page.locator('#model-btn-doigt')).toHaveAttribute('aria-pressed', 'true');
        await toucher('touchStart', [[200, 200]]);
        await toucher('touchMove', [[260, 220]]);
        await toucher('touchMove', [[320, 240]]);
        await toucher('touchEnd', []);
        expect((await ouvert(page)).objets).toBe(1);

        // Deux doigts : le tableau se déplace, rien ne s'écrit.
        const vue0 = (await ouvert(page)).vue;
        await toucher('touchStart', [[200, 200]]);
        await toucher('touchStart', [[200, 200], [300, 200]]);
        await toucher('touchMove', [[260, 260], [360, 260]]);
        await toucher('touchEnd', []);
        const vue1 = (await ouvert(page)).vue;
        // Le tableau suit les doigts : le point du tableau au coin de l'écran recule d'autant.
        expect(vue1.x - vue0.x).toBeCloseTo(-60, 0);
        expect(vue1.y - vue0.y).toBeCloseTo(-60, 0);
        expect((await ouvert(page)).objets, 'le pincement n\'a rien écrit').toBe(1);

        // « Écrire au doigt » éteint : un doigt seul déplace.
        await page.locator('#model-btn-doigt').click();
        await expect(page.locator('#model-btn-doigt')).toHaveAttribute('aria-pressed', 'false');
        await toucher('touchStart', [[200, 200]]);
        await toucher('touchMove', [[240, 200]]);
        await toucher('touchMove', [[280, 200]]);
        await toucher('touchEnd', []);
        expect((await ouvert(page)).objets).toBe(1);
        expect((await ouvert(page)).vue.x - vue1.x).toBeCloseTo(-80, 0);
    });
});

test.describe('tableau vide · le menu des tableaux et les fonds', () => {
    test('créer, renommer, dupliquer, supprimer : la liste et les contenus suivent, jamais l\'un sans l\'autre', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const premier = await nouveauTableau(page);
        await outil(page, 'stylo').click();
        await tracer(page, ligne(200, 150, 500, 260));
        const second = await nouveauTableau(page);
        expect(second).not.toBe(premier);
        let b = await base(page);
        expect(b.contenus[premier].objets.length, 'ouvrir un autre tableau écrit celui qu\'on quitte').toBe(1);
        expect(b.fiches.map((f) => f.nom)).toEqual([expect.stringMatching(/^Tableau du .+[^)]$/), expect.stringMatching(/^Tableau du .+ \(2\)$/)]);

        // Renommer : la fenêtre de Luciole ; un nom à chevrons s'affiche tel quel, sans devenir du HTML.
        await page.locator('#model-btn-tableaux').click();
        const rangee = (id) => page.locator('#model-tableaux-dropdown .tableau-menu-rangee').filter({ has: page.locator('[data-param="' + id + '"]') }).first();
        await rangee(premier).locator('[data-action="modelisation.renommerTableau"]').click();
        const saisie = page.getByRole('dialog').filter({ hasText: 'Renommer le tableau' });
        await saisie.locator('input').fill('Plan <img src=x onerror="window.__piege=1"> du cours');
        await saisie.getByRole('button', { name: 'Renommer' }).click();
        await expect.poll(async () => (await base(page)).fiches.find((f) => f.id === premier).nom).toBe('Plan <img src=x onerror="window.__piege=1"> du cours');
        await page.locator('#model-btn-tableaux').click();
        await expect(rangee(premier).locator('[data-action="modelisation.ouvrirTableau"]')).toHaveText('Plan <img src=x onerror="window.__piege=1"> du cours');
        expect(await page.locator('#model-tableaux-dropdown img[src="x"]').count()).toBe(0);
        expect(await page.evaluate(() => window.__piege)).toBeUndefined();

        // Dupliquer : une copie, avec le contenu, qui s'ouvre.
        await rangee(premier).locator('[data-action="modelisation.dupliquerTableau"]').click();
        await expect.poll(async () => (await base(page)).fiches.length).toBe(3);
        b = await base(page);
        const copie = b.fiches.find((f) => f.id !== premier && f.id !== second);
        expect(copie.nom).toBe('Plan <img src=x onerror="window.__piege=1"> du cours (copie)');
        expect(b.contenus[copie.id]).toEqual(b.contenus[premier]);
        await expect.poll(async () => (await ouvert(page))?.id).toBe(copie.id);

        // Supprimer le tableau ouvert : la fenêtre de Luciole ; fiche et contenu partent, les autres restent.
        await page.locator('#model-btn-tableaux').click();
        await rangee(copie.id).locator('[data-action="modelisation.supprimerTableau"]').click();
        const confirmer = page.getByRole('dialog').filter({ hasText: 'Supprimer le tableau' });
        await expect(confirmer).toContainText('sera effacé pour de bon');
        await confirmer.getByRole('button', { name: 'Supprimer' }).click();
        await expect.poll(async () => (await base(page)).fiches.length).toBe(2);
        b = await base(page);
        expect(Object.keys(b.contenus).sort()).toEqual([premier, second].sort());
        expect(await ouvert(page)).toBeNull();
        await expect(page.locator(SCENE)).toBeHidden();
    });

    // Défaut trouvé le 28 déc. 2026 en regardant la capture : tableau ouvert, la liste s'ouvrait SOUS la deuxième barre
    // (coupée par la bande défilante des fichiers, puis couverte par `.annot-barre2`). Un clic de banc sur un bouton
    // caché passait quand même tant qu'aucun tableau n'était ouvert.
    for (const largeur of [1180, 820]) {
        test('⭐ à ' + largeur + ' px, tableau ouvert : chaque geste du menu est visible et prend le toucher (44 px au moins)', async ({ page }) => {
            await page.setViewportSize({ width: largeur, height: largeur === 820 ? 1180 : 820 });
            await demarrer(page);
            await ouvrirLOutil(page);
            await nouveauTableau(page);
            await nouveauTableau(page);
            await page.locator('#model-btn-tableaux').click();
            const gestes = await page.evaluate(() => [...document.querySelectorAll('#model-tableaux-dropdown button')].map((b) => {
                const r = b.getBoundingClientRect();
                const touche = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
                return { nom: (b.textContent || b.title).trim().slice(0, 14), l: Math.round(r.width), h: Math.round(r.height), atteint: touche === b || b.contains(touche), dansLEcran: r.left >= 0 && r.right <= innerWidth };
            }));
            // ↻ lot C2-a : « Bibliothèque de tableaux… » en haut, et « Garder dans la bibliothèque » sur chaque rangée.
            // ↻ lot D : « Exporter… », inactif ici (le tableau est vide) et de la même taille.
            // ↻ lot E2-a : « Atelier de signes… », sous la bibliothèque.
            expect(gestes.length, '« + Tableau », la bibliothèque, l\'atelier et « Exporter… », puis cinq gestes par tableau').toBe(4 + 2 * 5);
            for (const g of gestes) {
                expect(g.atteint, g.nom + ' prend le toucher').toBe(true);
                expect(g.dansLEcran, g.nom + ' est dans l\'écran').toBe(true);
                expect(Math.min(g.l, g.h), g.nom + ' : cible de 44 px').toBeGreaterThanOrEqual(44);
            }
            // Tableau ouvert, la barre du haut tient sur une rangée à 1180 px. ↻ lot B2 : à 820 px, les trois boutons des
            // palettes (bibliothèque, Codes, Tampons) la font passer sur deux rangées, jamais plus.
            expect(await page.evaluate(() => document.getElementById('model-toolbar').getBoundingClientRect().height)).toBeLessThan(largeur === 820 ? 100 : 60);
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rien ne déborde en largeur').toBe(true);
        });
    }

    test('les quatre fonds : gardés sur la fiche, peints, repris au rechargement ; S3 : le tableau suivant prend le dernier', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const id = await nouveauTableau(page);
        expect((await ouvert(page)).fond, 'le premier tableau naît pointillé (Grégoire, 28 déc.)').toBe('pointille');
        await expect.poll(() => encre(page, 0), 'le pointillé est peint dès l\'ouverture').toBeGreaterThan(100);
        await page.locator('#model-btn-fond').click();
        await page.locator('#model-fond-motifs [data-motif="vierge"]').click();
        await expect.poll(async () => (await ouvert(page)).fond).toBe('vierge');
        await expect.poll(() => encre(page, 0), 'un tableau vierge n\'a aucun motif').toBe(0);
        await expect(page.locator('.model-motifs-du-document'), 'les motifs des documents ne se montrent pas sur un tableau').toHaveCSS('display', 'none');
        const noms = await page.locator('#model-fond-motifs [data-motif]').evaluateAll((els) => els.map((e) => e.textContent.trim()));
        expect(noms).toEqual(['Vierge', 'Ligné', 'Quadrillé', 'Pointillé']);

        const peints = {};
        for (const motif of ['pointille', 'ligne', 'quadrille']) {
            await page.locator('#model-btn-fond').click();
            await page.locator('#model-fond-motifs [data-motif="' + motif + '"]').click();
            await expect.poll(async () => (await ouvert(page)).fond).toBe(motif);
            await expect.poll(() => encre(page, 0), motif + ' est peint').toBeGreaterThan(100);
            // Le WebKit de Linux rend parfois une première lecture fausse (la même quel que soit le motif) : deux lectures égales.
            await expect.poll(async () => { const deja = peints[motif]; peints[motif] = await encre(page, 0); return peints[motif] === deja; }).toBe(true);
        }
        expect(peints.quadrille, 'le quadrillé a plus de traits que le ligné').toBeGreaterThan(peints.ligne);
        expect((await base(page)).fiches[0].fond).toBe('quadrille');

        await recharger(page);
        await ouvrirLOutil(page);
        await expect.poll(async () => (await ouvert(page))?.id).toBe(id);
        expect((await ouvert(page)).fond).toBe('quadrille');
        await expect.poll(() => encre(page, 0), 'le motif est repeint au rechargement').toBeGreaterThan(100);

        await nouveauTableau(page);
        expect((await ouvert(page)).fond, 'S3 : le dernier créé, pas le défaut').toBe('quadrille');
    });
});

test.describe('tableau vide · par groupe et par trimestre', () => {
    test('⭐ le tableau d\'un groupe n\'est pas montré à l\'autre ; celui de l\'hiver n\'est pas à l\'automne', async ({ page }) => {
        await demarrer(page, Object.assign({}, ESPACE, {
            a2026_groupesCours: [{ id: 'GC_AUT', coursId: 'C_BANC_1', groupeNum: '00009', trimestreId: 'a2026', actif: true }]
        }));
        await ouvrirLOutil(page);
        const deA = await nouveauTableau(page);
        const noms = () => page.locator('#model-tableaux-dropdown [data-action="modelisation.ouvrirTableau"]').evaluateAll((els) => els.map((e) => e.dataset.param));
        expect(await noms()).toEqual([deA]);

        await page.evaluate(async () => { await window.changerGroupeCoursActifV2('GC_B'); await db.flush(); });
        expect(await noms(), 'le groupe B ne voit pas le tableau du groupe A').toEqual([]);
        const deB = await nouveauTableau(page);
        expect(await noms()).toEqual([deB]);
        const fiches = (await base(page)).fiches;
        expect(fiches.map((f) => [f.id, f.groupeCoursId])).toEqual([[deA, 'GC_A'], [deB, 'GC_B']]);

        // L'automne : aucun tableau de l'hiver ; un tableau créé là s'écrit sous l'automne.
        await page.evaluate(async () => { await window.modelisation.enregistrerTableau(); window.changerTrimestreActif('a2026'); await db.flush(); });
        await recharger(page);
        await ouvrirLOutil(page);
        expect(await ouvert(page), 'le dernier tableau de l\'hiver ne se rouvre pas à l\'automne').toBeNull();
        expect(await noms()).toEqual([]);
        const deLAutomne = await nouveauTableau(page);
        await outil(page, 'stylo').click();
        await tracer(page, ligne(200, 150, 500, 260));
        await attendreEnregistre(page);
        const automne = await base(page, 'a2026');
        expect(automne.fiches.map((f) => f.id)).toEqual([deLAutomne]);
        expect(automne.contenus[deLAutomne].objets.length).toBe(1);
        const hiver = await base(page, 'h2027');
        expect(hiver.fiches.map((f) => f.id), 'l\'hiver n\'a pas bougé').toEqual([deA, deB]);
        expect(Object.keys(hiver.contenus).sort()).toEqual([deA, deB].sort());
    });

    test('⭐ changer de trimestre, trait pas encore enregistré : il s\'écrit sous le trimestre d\'OUVERTURE, rien sous celui d\'arrivée', async ({ page }) => {
        await demarrer(page, Object.assign({}, ESPACE, {
            a2026_groupesCours: [{ id: 'GC_AUT', coursId: 'C_BANC_1', groupeNum: '00009', trimestreId: 'a2026', actif: true }]
        }));
        await ouvrirLOutil(page);
        const id = await nouveauTableau(page);
        await outil(page, 'stylo').click();
        await tracer(page, ligne(200, 150, 500, 260));
        expect((await ouvert(page)).aEnregistrer, 'le trait attend encore son enregistrement').toBe(true);
        // Le trimestre change sous le tableau, sans passer par l'écran (à l'écran, le sélecteur est hors de l'onglet :
        // quitter l'onglet a déjà écrit). L'enregistrement différé tombe APRÈS le changement : c'est le cas à juger.
        await page.evaluate(() => { window.changerTrimestreActif('a2026'); });
        expect(await page.evaluate(() => window.obtenirTrimestreId())).toBe('a2026');
        await expect.poll(async () => { await page.evaluate(() => db.flush()); return (await base(page, 'h2027')).contenus[id].objets.length; }, { message: 'le trait est sous l\'hiver', timeout: 8000 }).toBe(1);
        const hiver = await base(page, 'h2027');
        expect(hiver.fiches.map((f) => f.id)).toEqual([id]);
        const automne = await base(page, 'a2026');
        expect(automne.fiches || [], 'aucune fiche sous l\'automne').toEqual([]);
        expect(Object.keys(automne.contenus), 'aucun contenu sous l\'automne').toEqual([]);
    });

    test('⭐ la page cachée en plein trait : le trait commencé est posé et écrit', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const id = await nouveauTableau(page);
        await outil(page, 'stylo').click();
        const r = await page.locator(SCENE).boundingBox();
        await page.mouse.move(r.x + 200, r.y + 200);
        await page.mouse.down();
        await page.mouse.move(r.x + 320, r.y + 240, { steps: 6 });
        // La page part (onglet caché, app mise en veille) sans que le doigt se lève.
        await page.evaluate(async () => { window.dispatchEvent(new Event('pagehide')); await db.flush(); });
        expect((await base(page)).contenus[id].objets.length).toBe(1);
        await page.mouse.up();
        expect((await ouvert(page)).objets, 'la levée qui suit n\'écrit pas un second trait').toBe(1);
    });

    test('sans trimestre : « + Tableau » est inactif et dit pourquoi ; rien n\'est écrit', async ({ page }) => {
        await fichiersEnBaseSousWebkit(page);
        await page.goto(indexHtml);
        await attendreApplication(page);
        await preparer(page);
        await ouvrirLOutil(page);
        await expect(page.locator('#model-vide-nouveau')).toBeDisabled();
        await page.locator('#model-btn-tableaux').click();
        await expect(page.locator('#model-tableaux-dropdown .tableau-menu-nouveau')).toBeDisabled();
        await expect(page.locator('#model-tableaux-dropdown')).toContainText('Crée d’abord un trimestre');
        expect(await page.evaluate(() => db.keysSync().filter((k) => /tableauxBlancs|tableauBlanc_/.test(k)))).toEqual([]);
    });
});

test.describe('tableau vide · quand l\'écriture ne peut pas se faire', () => {
    test('⭐ l\'écriture échoue : c\'est dit à l\'écran, le tableau reste écrit ; l\'essai suivant l\'enregistre', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const id = await nouveauTableau(page);
        await outil(page, 'stylo').click();
        await tracer(page, ligne(200, 150, 500, 260));
        await attendreEnregistre(page);

        // La base refuse d'écrire le contenu du tableau (plus de place).
        await page.evaluate(() => {
            const vrai = db.set.bind(db);
            window.__refus = 0;
            window.__lever = () => { db.set = vrai; };
            db.set = async function (k, v) {
                if (/_tableauBlanc_/.test(k)) { window.__refus++; const e = new Error('plus de place (banc)'); e.name = 'QuotaExceededError'; throw e; }
                return vrai(k, v);
            };
        });
        await tracer(page, ligne(200, 300, 500, 360));
        await expect.poll(() => page.evaluate(() => window.__refus), { timeout: 8000 }).toBeGreaterThan(0);
        await expect(page.locator('body')).toContainText('Tableau non enregistré');
        expect((await ouvert(page)).objets, 'le trait reste à l\'écran').toBe(2);
        expect((await ouvert(page)).aEnregistrer, 'et reste à écrire').toBe(true);
        expect((await base(page)).contenus[id].objets.length, 'la base garde le contenu d\'avant, entier').toBe(1);

        // La place revient : l'écriture suivante passe, sans rien perdre.
        await page.evaluate(() => window.__lever());
        expect(await page.evaluate(() => window.modelisation.enregistrerTableau())).toBe(true);
        await page.evaluate(() => db.flush());
        expect((await base(page)).contenus[id].objets.length).toBe(2);
    });

    test('⭐ trimestre clos : le tableau s\'ouvre et se déplace ; ni trait, ni tableau neuf, ni suppression', async ({ page }) => {
        const fiche = { id: 'TB_CLOS', nom: 'Tableau de l\'automne', fond: 'ligne', groupeCoursId: 'GC_AUT', dateCreation: '2026-10-01T12:00:00Z', dateModification: '2026-10-01T12:00:00Z' };
        const contenu = { version: 1, objets: [{ id: 'o1', k: 'trait', o: 'stylo', c: '#1d4ed8', e: 3, p: [100, 100, 0, 300, 180, 0, 500, 120, 0] }] };
        await demarrer(page, {
            trimestres: [Object.assign({}, TRIMESTRES[0], { archive: true, actif: true }), Object.assign({}, TRIMESTRES[1], { actif: false })],
            trimestreActif: 'a2026', cours: COURS,
            a2026_groupesCours: [{ id: 'GC_AUT', coursId: 'C_BANC_1', groupeNum: '00009', trimestreId: 'a2026', actif: true }],
            a2026_tableauxBlancs: [fiche], a2026_tableauBlanc_TB_CLOS: contenu
        });
        expect(await page.evaluate(() => window.estTrimestreArchive()), 'le banc est bien dans un trimestre clos').toBe(true);
        await ouvrirLOutil(page);
        // « + Tableau » : refusé à voix haute, comme tout geste qui écrit dans un trimestre clos ; rien n'est créé.
        await page.locator('#model-btn-tableaux').click();
        await page.locator('#model-tableaux-dropdown .tableau-menu-nouveau').click();
        await expect.poll(() => page.evaluate(() => (document.querySelector('.temoin-enregistrement-echec-texte') || {}).textContent || ''), 'le refus est dit').toMatch(/ce trimestre est clos, en lecture seule/);
        expect(await ouvert(page)).toBeNull();
        expect((await base(page, 'a2026')).fiches).toEqual([fiche]);
        await page.locator('#model-btn-tableaux').click();
        await page.locator('#model-tableaux-dropdown [data-action="modelisation.ouvrirTableau"]').click();
        await expect.poll(async () => (await ouvert(page))?.id).toBe('TB_CLOS');
        await expect.poll(() => encre(page, 2), 'ce qui y est écrit se voit').toBeGreaterThan(50);

        // Le stylo ne trace pas : il déplace.
        await outil(page, 'stylo').click();
        const vue0 = (await ouvert(page)).vue;
        await tracer(page, ligne(300, 300, 380, 340));
        const apres = await ouvert(page);
        expect(apres.objets).toBe(1);
        expect(apres.vue.x - vue0.x).toBeCloseTo(-80, 0);
        expect(apres.aEnregistrer).toBe(false);

        // Supprimer est refusé.
        await page.locator('#model-btn-tableaux').click();
        await page.locator('#model-tableaux-dropdown [data-action="modelisation.supprimerTableau"]').click();
        await expect.poll(() => page.evaluate(() => (document.querySelector('.temoin-enregistrement-echec-texte') || {}).textContent || ''), 'le refus est dit').toMatch(/ce trimestre est clos, en lecture seule/);
        expect(await page.getByRole('dialog').filter({ hasText: 'Supprimer le tableau' }).count()).toBe(0);
        const b = await base(page, 'a2026');
        expect(b.fiches).toEqual([fiche]);
        expect(b.contenus.TB_CLOS).toEqual(contenu);
    });
});

test.describe('tableau vide · le codex', () => {
    test('⭐ codex enregistré, ouvert sur un appareil vide : les tableaux y sont, entiers ; la place à l\'écran n\'y est pas', async ({ page, browser }) => {
        test.slow();   // deux appareils : le double de chargements
        await demarrer(page);
        await ouvrirLOutil(page);
        const id = await nouveauTableau(page);
        await outil(page, 'stylo').click();
        await tracer(page, ligne(200, 150, 500, 260));
        // ↻ lot B2 : une forme et une ligne voyagent comme les traits.
        await page.evaluate(() => window.travauxOutils.setOutilActif('rectangle'));
        await tracer(page, ligne(600, 150, 700, 250));
        await page.evaluate(() => window.travauxOutils.setOutilActif('fleche'));
        await tracer(page, ligne(600, 300, 700, 380));
        await outil(page, 'stylo').click();
        await attendreEnregistre(page);
        // Une place prise à l'écran, gardée sur l'appareil.
        await page.locator('[data-action="modelisation.tableauZoomPlus"]').click();
        await expect.poll(() => page.evaluate(() => localStorage.getItem('_codex_appareil_vuesTableauBlanc')), { timeout: 4000 }).not.toBeNull();
        // Un dernier trait, PAS encore écrit quand le codex part : l'enregistrement du codex l'écrit d'abord.
        await tracer(page, ligne(200, 300, 500, 360));
        expect((await ouvert(page)).aEnregistrer).toBe(true);
        const rendu = await page.evaluate(async () => {
            window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
            const codex = await Codex.generer({ nom: 'Codex du banc', confirmerCopiesManquantes: async () => true });
            const zip = await JSZip.loadAsync(await codex.blob.arrayBuffer());
            const texte = await zip.file('donnees.json').async('string');
            const o = new Uint8Array(await codex.blob.arrayBuffer());
            let binaire = '';
            for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
            return { b64: btoa(binaire), cles: Object.keys(JSON.parse(texte)).filter((k) => /tableau/i.test(k)), aLaPlace: /vuesTableauBlanc/.test(texte) };
        });
        expect(rendu.cles.sort()).toEqual(['h2027_tableauBlanc_' + id, 'h2027_tableauxBlancs']);
        expect(rendu.aLaPlace, 'S4 : la place à l\'écran ne voyage pas').toBe(false);
        const ici = await base(page);
        expect(ici.contenus[id].objets.length, 'le dernier trait a été écrit avant la lecture des clés').toBe(4);
        expect(ici.contenus[id].objets.map((o) => o.type || o.k)).toEqual(['trait', 'rectangle', 'fleche', 'trait']);

        const contexte = await browser.newContext({ viewport: { width: 1180, height: 820 } });
        const ailleurs = await contexte.newPage();
        ailleurs.setDefaultTimeout(20000);
        ailleurs.on('dialog', (d) => d.accept().catch(() => {}));
        await fichiersEnBaseSousWebkit(ailleurs);
        await ailleurs.goto(indexHtml);
        await attendreApplication(ailleurs);
        await preparer(ailleurs);
        await ailleurs.evaluate(async (b64) => {
            const octets = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
            await Codex.charger(new File([octets], 'codex-du-banc.zip', { type: 'application/zip' }));
            await db.flush();
        }, rendu.b64);
        expect(await base(ailleurs)).toEqual(ici);

        // Et il s'ouvre par l'écran, écrit.
        await ailleurs.reload();
        await attendreApplication(ailleurs);
        await preparer(ailleurs);
        await ouvrirLOutil(ailleurs);
        await ailleurs.locator('#model-btn-tableaux').click();
        await ailleurs.locator('#model-tableaux-dropdown [data-action="modelisation.ouvrirTableau"]').click();
        await expect.poll(async () => (await ouvert(ailleurs))?.objets).toBe(4);
        await expect.poll(() => encre(ailleurs, 2), 'l\'encre venue du codex est peinte').toBeGreaterThan(50);
        await contexte.close();
    });
});

test.describe('tableau vide · à côté d\'un document', () => {
    test('ouvrir un document ferme le tableau (écrit) et rend toute la barre d\'Annoter ; « Fermer » revient à l\'écran vide', async ({ page }) => {
        await demarrer(page);
        await page.evaluate(() => {
            const blobs = {};
            const avant = window.travauxStockage.recupererBlob;
            window.travauxStockage.stockerBlob = async (id, blob) => { blobs[id] = blob; };
            window.travauxStockage.recupererBlob = async function (id) { return blobs[id] || avant.apply(this, arguments); };
        });
        await ouvrirLOutil(page);
        const id = await nouveauTableau(page);
        await outil(page, 'stylo').click();
        await tracer(page, ligne(200, 150, 500, 260));

        const png = Buffer.from((await page.evaluate(() => {
            const c = document.createElement('canvas');
            c.width = 600; c.height = 800;
            const x = c.getContext('2d');
            x.fillStyle = '#ffffff'; x.fillRect(0, 0, 600, 800);
            return c.toDataURL('image/png');
        })).split(',')[1], 'base64');
        const [choix] = await Promise.all([
            page.waitForEvent('filechooser'),
            page.locator('#model-toolbar [data-action="modelisation.ouvrirFichierLocal"]').first().click()
        ]);
        await choix.setFiles({ name: 'banc-tableau.png', mimeType: 'image/png', buffer: png });
        await page.waitForFunction(() => window.travauxAnnotation.estActif() && document.getElementById('model-canvas-annotation').width > 100);
        expect(await ouvert(page)).toBeNull();
        await page.evaluate(() => db.flush());
        expect((await base(page)).contenus[id].objets.length, 'le trait du tableau quitté est écrit').toBe(1);
        await expect(page.locator(SCENE)).toBeHidden();
        // La barre d'Annoter est entière : Sélection, Texte, les familles Formes et Lignes sont revenues.
        for (const sel of ['[data-outil="selection"]', '[data-outil="texte"]', '#travaux-btn-dupliquer', '#travaux-btn-supprimer']) {
            await expect(page.locator(CADRE + ' .barre2-outils ' + sel).first(), sel).toBeVisible();
        }
        expect(await page.locator(CADRE + ' #model-btn-doigt').count(), '« Écrire au doigt » ne vaut que pour un tableau').toBe(0);
        await expect(page.locator(CADRE + ' #travaux-barre2-pop-gomme .annot-effacer')).toHaveText('Effacer la page');
    });
});

test.describe('tableau vide · chargé à la demande', () => {
    /** Ce que les couches synchrones de `db` tiennent d'un contenu de tableau, et ce qu'elles savent de sa clé. */
    const couches = (page, cle) => page.evaluate((k) => ({
        memoire: db.memoryCache.has(k),
        local: localStorage.getItem(k) !== null,
        getSync: db.getSync(k, null),
        connue: db.keysSync().indexOf(k) !== -1
    }), cle);

    test('⭐ au démarrage, aucun contenu de tableau n\'est en mémoire : il se lit à l\'ouverture, et repart après l\'écriture', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        // Un petit tableau (sous le seuil de localStorage) et un gros (au-dessus) : aucun des deux ne doit rester.
        const petit = await nouveauTableau(page);
        await outil(page, 'stylo').click();
        await tracer(page, ligne(200, 150, 500, 260));
        await attendreEnregistre(page);
        const gros = await nouveauTableau(page);
        await page.evaluate(async (id) => {
            const p = [];
            for (let i = 0; i < 300; i++) p.push(i, (i * 7) % 400, 50);
            const objets = [];
            for (let n = 0; n < 60; n++) objets.push({ id: 'banc' + n, k: 'trait', o: 'stylo', c: '#111111', e: 2, p: p.map((v, i) => (i % 3 === 1 ? v + n : v)) });
            await window.TableauBlancTableaux.enregistrerContenu('h2027', id, { version: 1, objets });
        }, gros);
        const clePetit = 'h2027_tableauBlanc_' + petit, cleGros = 'h2027_tableauBlanc_' + gros;
        expect(JSON.stringify((await base(page)).contenus[gros]).length, 'le gros dépasse le seuil de 25 600 caractères').toBeGreaterThan(25600);

        await recharger(page);
        // La page n'a pas encore ouvert l'outil : rien n'a été lu.
        for (const cle of [clePetit, cleGros]) {
            expect(await couches(page, cle), cle).toEqual({ memoire: false, local: false, getSync: null, connue: true });
        }
        // Ouvrir le gros : ses 60 traits sont là, lus à ce moment ; la base, elle, ne le garde toujours pas.
        await ouvrirLOutil(page);
        await page.locator('#model-btn-tableaux').click();
        await page.locator('#model-tableaux-dropdown [data-action="modelisation.ouvrirTableau"][data-param="' + gros + '"]').first().click();
        await expect.poll(async () => { const o = await ouvert(page); return o && o.id === gros ? o.objets : null; }).toBe(60);
        expect((await couches(page, cleGros)).memoire).toBe(false);
        // Un trait de plus : écrit, puis la mémoire de la base le relâche ; le petit n'a jamais été lu.
        await outil(page, 'stylo').click();
        await tracer(page, ligne(220, 420, 520, 440));
        expect((await ouvert(page)).objets).toBe(61);
        await attendreEnregistre(page);
        expect((await base(page)).contenus[gros].objets.length).toBe(61);
        expect(await couches(page, cleGros)).toEqual({ memoire: false, local: false, getSync: null, connue: true });
        expect(await couches(page, clePetit)).toEqual({ memoire: false, local: false, getSync: null, connue: true });
    });

    test('⭐ une écriture synchrone ne reste en mémoire que jusqu\'à son commit ; supprimer retire la clé, même après rechargement', async ({ page }) => {
        await demarrer(page);
        const cle = 'h2027_tableauBlanc_banc-direct';
        // Juste après `setSync` : la mémoire la porte (la lecture reste juste avant le commit).
        const pendant = await page.evaluate(async (k) => {
            db.setSync(k, { version: 1, objets: [] });
            const enMemoire = db.memoryCache.has(k);
            const lue = await db.get(k, null);
            return { enMemoire, lue };
        }, cle);
        expect(pendant).toEqual({ enMemoire: true, lue: { version: 1, objets: [] } });
        await page.evaluate(() => db.flush());
        await expect.poll(() => couches(page, cle)).toEqual({ memoire: false, local: false, getSync: null, connue: true });
        expect(await page.evaluate((k) => db.get(k, null), cle)).toEqual({ version: 1, objets: [] });

        await recharger(page);
        expect(await couches(page, cle)).toEqual({ memoire: false, local: false, getSync: null, connue: true });
        await page.evaluate(async (k) => { db.removeSync(k); await db.flush(); }, cle);
        expect((await couches(page, cle)).connue).toBe(false);
        await recharger(page);
        expect((await couches(page, cle)).connue).toBe(false);
        expect(await page.evaluate((k) => db.get(k, null), cle)).toBeNull();
    });

    test('⭐ la lecture échoue : le tableau ne s\'ouvre pas, c\'est dit, et rien n\'est écrit à sa place', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const id = await nouveauTableau(page);
        await outil(page, 'stylo').click();
        await tracer(page, ligne(200, 150, 500, 260));
        await attendreEnregistre(page);
        const autre = await nouveauTableau(page);
        // La base refuse de lire le premier tableau.
        await page.evaluate((id) => {
            const lire = db.get.bind(db);
            window.__lire = lire;
            db.get = async (k, d) => { if (k === 'h2027_tableauBlanc_' + id) { const e = new Error('banc'); e.name = 'InvalidStateError'; throw e; } return lire(k, d); };
        }, id);
        await page.locator('#model-btn-tableaux').click();
        await page.locator('#model-tableaux-dropdown [data-action="modelisation.ouvrirTableau"][data-param="' + id + '"]').first().click();
        await expect(page.locator('body')).toContainText('Tableau non ouvert');
        expect(await ouvert(page), 'aucun tableau n\'est ouvert : surtout pas un tableau vide').toBeNull();
        // La lecture revenue, le tableau s'ouvre avec son trait.
        await page.evaluate(() => { db.get = window.__lire; });
        expect((await base(page)).contenus[id].objets.length).toBe(1);
        await page.locator('#model-btn-tableaux').click();
        await page.locator('#model-tableaux-dropdown [data-action="modelisation.ouvrirTableau"][data-param="' + id + '"]').first().click();
        await expect.poll(async () => { const o = await ouvert(page); return o && o.id === id ? o.objets : null; }).toBe(1);
        expect(autre).not.toBe(id);
    });

    test('⭐ fermer un tableau dont l\'écriture traîne et le rouvrir aussitôt : le dernier trait est là, un seul tableau est monté', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const a = await nouveauTableau(page);
        const b = await nouveauTableau(page);
        const couchesDUnTableau = await page.locator(SCENE + ' canvas').count();
        // L'écriture d'un contenu traîne (un iPad chargé) : elle ne part vers la base qu'après un délai.
        await page.evaluate(() => {
            const ecrire = db.set.bind(db);
            db.set = async (k, v) => { if (/_tableauBlanc_/.test(k)) await new Promise((r) => setTimeout(r, 1200)); return ecrire(k, v); };
        });
        await outil(page, 'stylo').click();
        await tracer(page, ligne(200, 150, 500, 260));
        expect((await ouvert(page)).aEnregistrer, 'le trait n\'est pas encore écrit').toBe(true);
        // Passer à l'autre tableau, puis revenir, sans rien attendre entre les deux.
        await page.evaluate(([a, b]) => { window.modelisation.ouvrirTableau(a); return window.modelisation.ouvrirTableau(b); }, [a, b]);
        await expect.poll(async () => { const o = await ouvert(page); return o && o.id === b ? o.objets : null; }).toBe(1);
        expect(await page.locator(SCENE + ' canvas').count(), 'l\'ouverture abandonnée (l\'autre tableau) n\'a rien monté').toBe(couchesDUnTableau);
        expect((await base(page)).contenus[b].objets.length).toBe(1);
        expect((await base(page)).contenus[a].objets.length, 'l\'autre tableau n\'a rien reçu').toBe(0);
    });
});

// BREAK-TESTS (28 déc. 2026) — chaque protection retirée, l'essai nommé rougit :
//   - `planifierEnregistrement` vidé (js/modelisation.js) → « un tableau écrit, la page rechargée » ;
//   - l'enregistrement retiré de la fermeture → « quitter l'onglet en plein délai » ;
//   - `tableauPeutEcrire` rendu toujours vrai → « trimestre clos » ;
//   - `_ecrireLeTableauOuvert` retiré de `genererCodex` (js/codex.js) → « codex enregistré » ;
//   - la règle `.tableau-ouvert` retirée de styles.css → « la barre d'un tableau ne montre que… » ;
//   - le filtre par groupe retiré de `documentsAffiches` (js/tableau-blanc-rangement.js) → « le tableau d'un groupe n'est pas montré à l'autre » ;
//   - `#model-toolbar` ramené sous la deuxième barre (z-index, styles.css) → « chaque geste du menu est visible et prend le toucher » ;
//   - l'enregistrement fait sous le trimestre AFFICHÉ au lieu de celui d'ouverture → « changer de trimestre, trait pas encore enregistré » ;
//   - le trait du stylo REMPLI (contour unique gauche-puis-droite, ou disques tournés à l'envers) au lieu d'être tracé
//     (js/tableau-blanc-moteur.js, `morceauxDuStylo`) → « un trait épais… est plein » ;
//   - `pagehide` qui n'enregistre plus (js/modelisation.js) → « la page cachée en plein trait » ;
//   - la clé de la place sans son préfixe `_codex_` → « codex enregistré » et « la page rechargée ».
//   - CHARGÉ À LA DEMANDE (28 déc., js/db.js) : `CLE_A_LA_DEMANDE` qui ne reconnaît plus rien → « au démarrage, aucun
//     contenu de tableau n'est en mémoire » ; la libération après le commit retirée de `_trackWrite` → « une écriture
//     synchrone ne reste en mémoire que jusqu'à son commit » ; `_clesALaDemande` oublié de `keysSync` → les deux ;
//     le `try` de l'ouverture qui ouvre un tableau vide sur un échec → « la lecture échoue » ;
//     `await derniereFermeture` retiré de `ouvrirTableau`, ou le rang d'ouverture qui n'abandonne plus la demande
//     dépassée → « fermer un tableau dont l'écriture traîne et le rouvrir aussitôt ».
