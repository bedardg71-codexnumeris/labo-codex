// Tableau blanc, lot E1 (31 déc. 2026) — LE SIGNE ET LES SIX TABLEAUX D'EXEMPLE, sur la vraie page et la vraie base.
//
// Jugé ici :
//   1. la fenêtre « Bibliothèque de tableaux » : le groupe « Exemples de Luciole » après les modèles de l'enseignant,
//      six rangées avec leur petite vue, ni renommer ni supprimer ni exporter, le repli ;
//   2. les six exemples ouverts par « Utiliser dans ce trimestre », à 1180 et à 820 px, en clair et en sombre ;
//   3. ⛔ un exemple n'est écrit nulle part tant qu'on ne l'utilise pas ; utilisé, c'est une copie ordinaire ;
//   4. un signe sur le tableau : pris, déplacé, tourné (crans de 15°), agrandi, dupliqué, annulé, rechargé ; « Cacher
//      ce qui est écrit » le laisse ; « Déverrouiller », « Verrouiller » ; le rendu hors écran (petite vue, export) ;
//   5. en démo : permis ; en trimestre clos : refusé.
//
// DOSSIER_CAPTURES=<dossier> : enregistre les six tableaux et la fenêtre.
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
/** Un signe et un schéma fictifs, posés au milieu de ce qu'on voit. */
const CARRE = { id: 'a', k: 'signe', nom: 'Carré', x: 0, y: 0, a: 0, s: 1, m: 1, pieces: [{ id: 'a1', t: 'rect', w: 120, h: 60, c: '#d8322a', eb: 0 }, { id: 'a2', t: 'texte', txt: 'H\u2082O', z: 24, c: '#ffffff' }] };
const MONTAGE = { id: 'm', k: 'signe', bloc: 1, nom: 'Montage', x: 0, y: 0, a: 0, s: 1, m: 1, pieces: [
    { id: 'm1', t: 'groupe', nom: 'Rond', x: -100, y: 0, pieces: [{ id: 'm1a', t: 'ellipse', w: 60, h: 60, c: '#2f5fd0' }] },
    { id: 'm2', t: 'groupe', nom: 'Boîte', x: 100, y: 0, pieces: [{ id: 'm2a', t: 'rect', w: 60, h: 60, c: '#2e9e48' }] },
    { id: 'm3', t: 'ligne', nom: 'Lien', p: [-70, 0, 70, 0], e: 4, fl: 1, c: '#1a1a2e' }] };
async function poser(page, signe) {
    const ids = await page.evaluate((s) => window.modelisation.tableauOuvert().moteur.poserSignes([s]).map((o) => o.id), signe);
    expect(ids.length).toBe(1);
    return ids[0];
}
const unSigne = async (page, id) => (await signes(page)).filter((o) => o.id === id)[0];
const selection = (page) => page.evaluate(() => window.modelisation.tableauOuvert().moteur.selection().map((o) => o.id));

test.describe('lot E1 · la fenêtre : « Exemples de Luciole »', () => {
    test('⭐ sur un codex vide : le groupe, six exemples avec leur petite vue, « Fourni par Luciole », aucun geste de retrait', async ({ page }) => {
        const e = erreurs(page);
        await demarrer(page);
        await ouvrirLOutil(page);
        await ouvrirLaBibliotheque(page);
        await expect(page.locator('#listeTableauxModeles .biblio2-groupe .biblio2-intertitre')).toHaveText(GROUPE);
        await expect(rangeesDesExemples(page)).toHaveCount(6);
        await expect(rangeesDesExemples(page).locator('.biblio2-rangee-nom > span:last-child')).toHaveText(['Cinéma : plan de tournage', 'Chimie : atomes et molécules',
            'Physique : forces et plan incliné', 'Génie mécanique : transmission', 'Biologie : circulation sanguine', 'Biologie : écosystème']);
        await expect(rangeesDesExemples(page).locator('.biblio2-rangee-meta')).toHaveText(new Array(6).fill('Fourni par Luciole'));
        // La petite vue : une image dessinée à l'ouverture, pas un fichier.
        await expect(rangeesDesExemples(page).locator('img.tableau-biblio-vue')).toHaveCount(6);
        const sources = await rangeesDesExemples(page).locator('img.tableau-biblio-vue').evaluateAll((L) => L.map((i) => i.getAttribute('src')));
        sources.forEach((s) => { expect(s).toMatch(/^data:image\/jpeg;base64,/); expect(s.length).toBeGreaterThan(3000); });
        for (const id of EXEMPLES) {
            await expect(boutonUtiliser(page, id)).toBeVisible();
            for (const geste of ['tableauBlancBibliotheque.renommer', 'tableauBlancBibliotheque.supprimer', 'TableauBlancPartage.exporter']) {
                await expect(page.locator(FENETRE + ' [data-action="' + geste + '"][data-param="' + id + '"]')).toHaveCount(0);
            }
        }
        if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, 'e1-fenetre-codex-vide-1180.png') });
        expect(e).toEqual([]);
    });

    test('⭐ sur un codex qui a ses modèles : les exemples viennent APRÈS, sous leur intertitre', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const id = await nouveauTableau(page);
        await poser(page, CARRE);
        await attendreEnregistre(page);
        await page.evaluate(async (id) => { await window.TableauBlancBibliotheque.garder({ trimestreId: 'h2027', id }, { nom: 'Mon modèle' }); await db.flush(); }, id);
        await ouvrirLaBibliotheque(page);
        const lignes = await page.locator('#listeTableauxModeles > li').evaluateAll((L) => L.map((li) => (li.classList.contains('biblio2-groupe') ? 'GROUPE:' : '') + (li.querySelector('.biblio2-intertitre') || li.querySelector('.biblio2-rangee-nom > span:last-child') || li.querySelector('.biblio2-rangee-nom') || li).textContent.trim()));
        expect(lignes.slice(0, 3)).toEqual(['Mon modèle', 'GROUPE:' + GROUPE, 'Cinéma : plan de tournage']);
        expect(lignes.length).toBeGreaterThanOrEqual(8);
        // Le modèle de l'enseignant garde ses gestes ; il porte un signe et se redessine en petite vue.
        await expect(page.locator(FENETRE + ' [data-action="tableauBlancBibliotheque.supprimer"]')).toHaveCount(1);
        if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, 'e1-fenetre-codex-plein-1180.png') });
    });

    test('⭐ replier le groupe cache les six rangées, le filtre des dossiers ne les ramène pas ; « Montrer » les ramène', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        await ouvrirLaBibliotheque(page);
        await page.evaluate(() => window.tableauBlancBibliotheque.replierExemples());
        await expect(page.locator('#listeTableauxModeles')).toHaveClass(/tableau-exemples-replies/);
        await expect(rangeesDesExemples(page).first()).toBeHidden();
        await expect(page.locator('#listeTableauxModeles .biblio2-groupe .biblio2-intertitre')).toBeVisible();
        const select = page.locator(FENETRE + ' .biblio2-select').first();
        await select.selectOption('__tous__');
        await expect(rangeesDesExemples(page).first()).toBeHidden();
        await expect(page.locator(FENETRE + ' [data-action="tableauBlancBibliotheque.replierExemples"]')).toHaveText('Montrer les exemples');
        await page.evaluate(() => window.tableauBlancBibliotheque.replierExemples());
        await expect(rangeesDesExemples(page).first()).toBeVisible();
        await expect(page.locator(FENETRE + ' [data-action="tableauBlancBibliotheque.replierExemples"]')).toHaveText('Replier les exemples');
    });

    test('⭐ ouvrir la fenêtre et regarder les exemples n\'écrit RIEN ; aucune clé ne porte un exemple', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const avant = await cles(page);
        await ouvrirLaBibliotheque(page);
        await expect(rangeesDesExemples(page).locator('img.tableau-biblio-vue')).toHaveCount(6);
        await page.keyboard.press('Escape');
        const apres = await cles(page);
        expect(Object.keys(apres)).toEqual(Object.keys(avant));
        expect(apres).toEqual(avant);
        expect(JSON.stringify(apres)).not.toMatch(/TX_|"k\\?":\\?"signe/);
        // Le magasin de fichiers n'a rien reçu non plus (la petite vue reste en mémoire).
        expect(await page.evaluate(() => (db.getSync('imagesTableauxBibliotheque', []) || []).length)).toBe(0);
    });
});

for (const [largeur, hauteur] of [[1180, 820], [820, 1180]]) {
    for (const clair of [true, false]) {
        test(`lot E1 · ⭐ les six exemples s'ouvrent à ${largeur} px, ${clair ? 'clair' : 'sombre'}`, async ({ page }) => {
            test.setTimeout(120000);
            const e = erreurs(page);
            await page.setViewportSize({ width: largeur, height: hauteur });
            await demarrer(page);
            await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c); }, clair);
            await ouvrirLOutil(page);
            for (const id of EXEMPLES) {
                await utiliser(page, id);
                const attendu = await page.evaluate((id) => window.TableauBlancExemples.contenu(id), id);
                expect(await objets(page)).toEqual(attendu.objets);
                // Ouvert sur « Tout voir » : la vue est réduite, et le canevas des images porte les signes.
                expect((await page.evaluate(() => window.modelisation.tableauOuvert().moteur.vue())).z).toBeLessThan(1);
                await expect.poll(() => peint(page, 'images')).toBeGreaterThan(3000);
                // Le tableau tient dans la scène : rien de ce qu'il porte ne déborde de ce qu'on voit, en largeur.
                const vu = await page.evaluate(() => {
                    const t = window.modelisation.tableauOuvert(), v = t.moteur.vue(), r = document.querySelector('#model-tableau-scene').getBoundingClientRect();
                    const S = window.TableauBlancSignes;
                    let x1 = Infinity, x2 = -Infinity;
                    t.moteur.contenu().objets.filter((o) => o.k === 'signe').forEach((o) => { const b = S.boite(o); x1 = Math.min(x1, b[0]); x2 = Math.max(x2, b[2]); });
                    return { gauche: (x1 - v.x) * v.z, droite: (x2 - v.x) * v.z, largeur: r.width };
                });
                expect(vu.gauche).toBeGreaterThanOrEqual(-1);
                expect(vu.droite).toBeLessThanOrEqual(vu.largeur + 1);
                if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, `e1-${id.slice(3)}-${largeur}-${clair ? 'clair' : 'sombre'}.png`) });
            }
            // Six tableaux ordinaires dans le trimestre, chacun lié à son exemple ; rien dans la bibliothèque.
            const liste = await page.evaluate(() => window.TableauBlancTableaux.lireListe('h2027').map((f) => f.modele).sort());
            expect(liste).toEqual(EXEMPLES.slice().sort());
            expect(await page.evaluate(() => db.keysSync().filter((k) => /^bibliothequeTableau/.test(k)))).toEqual([]);
            expect(e).toEqual([]);
        });
    }
}

test.describe('lot E1 · un exemple utilisé est une copie ordinaire', () => {
    test('⭐ il survit au rechargement, tel quel, et l\'exemple est offert de nouveau (« déjà dans ce trimestre »)', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const id = await utiliser(page, 'TX_physique');
        await attendreEnregistre(page);
        const avant = await objets(page);
        await recharger(page);
        await ouvrirLOutil(page);
        const lu = await page.evaluate((id) => window.TableauBlancTableaux.lireContenu('h2027', id), id);
        expect(lu.objets).toEqual(avant);
        await ouvrirLaBibliotheque(page);
        await expect(rangeesDesExemples(page).nth(2).locator('.biblio2-rangee-meta')).toContainText('déjà dans ce trimestre');
        await expect(boutonUtiliser(page, 'TX_physique')).toBeVisible();
    });

    test('⭐ en démo : un exemple s\'utilise ; rien n\'entre dans la bibliothèque', async ({ page }) => {
        await demarrer(page);
        await page.evaluate(async () => { await window.activerModeDemo(); });
        await expect.poll(() => page.evaluate(() => window.modelisation && window.TableauBlancBibliotheque.estDeLaDemo(db.getSync('trimestreActif', '')))).toBeTruthy();
        await preparer(page);
        await ouvrirLOutil(page);
        await utiliser(page, 'TX_genie');
        expect((await signes(page)).length).toBeGreaterThan(10);
        expect(await page.evaluate(() => db.keysSync().filter((k) => /^bibliothequeTableau/.test(k)))).toEqual([]);
    });

    test('⭐ dans un trimestre clos : « Utiliser » un exemple est refusé, rien n\'est créé', async ({ page }) => {
        await demarrer(page);
        await activer(page, 'e2026');
        await ouvrirLOutil(page);
        await ouvrirLaBibliotheque(page);
        await boutonUtiliser(page, 'TX_cinema').click();
        await expect.poll(() => page.evaluate(() => window.TableauBlancTableaux.lireListe('e2026').length)).toBe(0);
        expect(await page.evaluate(() => db.keysSync().filter((k) => /tableauBlanc_/.test(k)))).toEqual([]);
    });
});

test.describe('lot E1 · un signe sur le tableau', () => {
    test('⭐ dans un trimestre clos : un schéma se voit, ne se prend pas ; ni « Déverrouiller », ni poser, ni dupliquer n\'écrit', async ({ page }) => {
        await demarrer(page);
        await page.evaluate(async (schema) => {
            db.setSync('e2026_tableauxBlancs', [{ id: 'TB_CLOS', nom: 'Tableau de l\'été', fond: 'vierge', groupeCoursId: 'GC_ETE', dateCreation: '2026-07-01T10:00:00Z', dateModification: '2026-07-01T10:00:00Z' }]);
            await db.flush();
            await window.TableauBlancTableaux.enregistrerContenu('e2026', 'TB_CLOS', { version: 1, objets: [Object.assign({}, schema, { id: 'clos', x: 400, y: 300 })] });
            await db.flush();
        }, MONTAGE);
        await activer(page, 'e2026');
        await ouvrirLOutil(page);
        await page.evaluate(() => window.modelisation.ouvrirTableau('TB_CLOS'));
        await expect.poll(async () => { const o = await ouvert(page); return o && o.id; }).toBe('TB_CLOS');
        await expect.poll(() => peint(page, 'images')).toBeGreaterThan(1000);
        const avant = JSON.stringify(await objets(page));
        await choisir(page, 'selection');
        await cliquer(page, 500, 300);
        const gestes = await page.evaluate((schema) => {
            const m = window.modelisation.tableauOuvert().moteur;
            return [m.selection().length, m.verrouillerSelection(false), m.poserSignes([schema]).length, m.dupliquerSelection()];
        }, MONTAGE);
        expect(gestes).toEqual([0, false, 0, false]);
        expect(JSON.stringify(await objets(page))).toBe(avant);
        await expect(page.locator('#model-btn-deverrouiller')).toBeHidden();
    });

    test('⭐ pris par son cadre, déplacé, agrandi en gardant ses proportions, annulé et rétabli', async ({ page }) => {
        const e = erreurs(page);
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        const id = await poser(page, CARRE);
        await expect.poll(() => peint(page, 'images')).toBeGreaterThan(1000);
        const depart = await unSigne(page, id);
        expect(depart.pieces.map((p) => p.id)).not.toContain('a1');   // posé : des ids neufs, pièces comprises
        await choisir(page, 'selection');
        await cliquer(page, depart.x + 40, depart.y + 20);             // dans le cadre, hors du texte
        expect(await selection(page)).toEqual([id]);

        await glisser(page, [depart.x + 40, depart.y + 20], [depart.x + 140, depart.y - 30]);
        const deplace = await unSigne(page, id);
        expect(Math.abs(deplace.x - depart.x - 100)).toBeLessThan(2);
        expect(Math.abs(deplace.y - depart.y + 50)).toBeLessThan(2);
        expect(deplace.pieces).toEqual(depart.pieces);

        // Le coin bas droit, tiré plus loin en largeur qu'en hauteur : le signe grandit d'un bloc.
        const b = await boiteDe(page, id);
        await glisser(page, [b[2], b[3]], [b[2] + (b[2] - b[0]), b[3] + 5]);
        const grand = await unSigne(page, id);
        expect(grand.s).toBeGreaterThan(1.8);
        expect(grand.s).toBeLessThan(2.2);
        const g = await boiteDe(page, id);
        expect((g[2] - g[0]) / (g[3] - g[1])).toBeCloseTo((b[2] - b[0]) / (b[3] - b[1]), 1);
        expect(grand.pieces).toEqual(depart.pieces);

        await page.evaluate(() => window.modelisation.tableauOuvert().moteur.annuler());
        expect((await unSigne(page, id)).s).toBe(1);
        await page.evaluate(() => window.modelisation.tableauOuvert().moteur.annuler());
        expect((await unSigne(page, id)).x).toBe(depart.x);
        await page.evaluate(() => { const m = window.modelisation.tableauOuvert().moteur; m.retablir(); m.retablir(); });
        expect(await unSigne(page, id)).toEqual(grand);
        expect(e).toEqual([]);
    });

    test('⭐ pendant qu\'on le glisse, le signe reste à l\'écran : il se peint en main, pas avec les images', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        const id = await poser(page, CARRE);
        const o = await unSigne(page, id);
        await choisir(page, 'selection');
        const rouges = (couche) => page.evaluate((couche) => {
            const c = document.querySelector('#model-tableau-scene canvas.tableau-couche-' + couche);
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            let n = 0;
            for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] > 190 && d[i + 1] < 90 && d[i + 2] < 90) n++;
            return n;
        }, couche);
        await expect.poll(() => rouges('images')).toBeGreaterThan(1000);
        const a = await aLEcran(page, o.x + 40, o.y + 20), b = await aLEcran(page, o.x + 160, o.y + 60);
        await page.mouse.move(a[0], a[1]);
        await page.mouse.down();
        await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 4 });
        await page.mouse.move(b[0], b[1], { steps: 4 });
        await expect.poll(() => rouges('vif')).toBeGreaterThan(1000);
        expect(await rouges('images')).toBe(0);
        await page.mouse.up();
        await expect.poll(() => rouges('images')).toBeGreaterThan(1000);
        expect(await rouges('vif')).toBe(0);
    });

    test('⭐ tourné par sa poignée ronde : autour de son milieu, par crans de 15°', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        const id = await poser(page, CARRE);
        const depart = await unSigne(page, id);
        await choisir(page, 'selection');
        await cliquer(page, depart.x + 40, depart.y + 20);
        const b = await boiteDe(page, id), z = (await page.evaluate(() => window.modelisation.tableauOuvert().moteur.vue())).z;
        const poignee = [(b[0] + b[2]) / 2, b[1] - 26 / z];
        // Vers la droite du milieu, à peu près à l'horizontale : un quart de tour, à 3° près ramené au cran.
        const rayon = 120;
        await glisser(page, poignee, [depart.x + rayon * Math.cos(-3 * Math.PI / 180), depart.y + rayon * Math.sin(-3 * Math.PI / 180)]);
        const tourne = await unSigne(page, id);
        expect(tourne.a).toBe(90);
        const c = await page.evaluate((id) => window.TableauBlancSignes.centre(window.modelisation.tableauOuvert().moteur.contenu().objets.filter((o) => o.id === id)[0]), id);
        expect(Math.abs(c[0] - depart.x)).toBeLessThan(1);
        expect(Math.abs(c[1] - depart.y)).toBeLessThan(1);
        // Loin d'un cran : l'angle libre est gardé.
        const b2 = await boiteDe(page, id);
        await glisser(page, [(b2[0] + b2[2]) / 2, b2[1] - 26 / z], [depart.x + rayon * Math.cos(-38 * Math.PI / 180), depart.y + rayon * Math.sin(-38 * Math.PI / 180)]);
        const libre = (await unSigne(page, id)).a;
        expect(libre % 15).not.toBe(0);
        expect(Math.abs(libre - 142)).toBeLessThan(3);
        await page.evaluate(() => { const m = window.modelisation.tableauOuvert().moteur; m.annuler(); m.annuler(); });
        expect((await unSigne(page, id)).a).toBe(0);
    });

    test('⭐ dupliqué : un second signe, décalé, dont aucune pièce ne partage un id avec le premier', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        const id = await poser(page, MONTAGE);
        const depart = await unSigne(page, id);
        await choisir(page, 'selection');
        await cliquer(page, depart.x, depart.y + 20);
        expect(await selection(page)).toEqual([id]);
        await page.locator('#travaux-btn-dupliquer').click();
        await expect.poll(async () => (await signes(page)).length).toBe(2);
        const L = await signes(page);
        const ids = (o, acc = []) => { acc.push(o.id); (o.pieces || []).forEach((p) => ids(p, acc)); return acc; };
        const tous = ids(L[0]).concat(ids(L[1]));
        expect(new Set(tous).size).toBe(tous.length);
        expect(L[1].bloc).toBe(1);
        expect(L[1].x).not.toBe(L[0].x);
        const sansIds = (o) => JSON.stringify(o, (k, v) => (k === 'id' || k === 'x' || k === 'y' ? undefined : v));
        expect(JSON.parse(sansIds(L[1])).pieces.length).toBe(3);
    });

    test('⭐ deux signes l\'un sur l\'autre : le plus haut se prend ; « Mettre derrière » donne la main à l\'autre ; supprimé, puis remis par Annuler', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        const dessous = await poser(page, CARRE);
        const dessus = await poser(page, Object.assign({}, CARRE, { nom: 'Second' }));
        const o = await unSigne(page, dessous);
        await page.evaluate(([id, x, y]) => {
            const m = window.modelisation.tableauOuvert().moteur;
            m.contenu().objets.filter((s) => s.id === id)[0].x = x; m.contenu().objets.filter((s) => s.id === id)[0].y = y;
            m.zoomer(1.0001);
        }, [dessus, o.x, o.y]);
        await choisir(page, 'selection');
        await cliquer(page, o.x - 700, o.y);
        await cliquer(page, o.x + 40, o.y + 20);
        expect(await selection(page)).toEqual([dessus]);
        await page.evaluate(() => window.modelisation.tableauOuvert().moteur.ordonnerSelection(false));
        expect((await signes(page)).map((s) => s.id)).toEqual([dessus, dessous]);
        await cliquer(page, o.x - 700, o.y);
        await cliquer(page, o.x + 40, o.y + 20);
        expect(await selection(page)).toEqual([dessous]);
        await page.evaluate(() => window.modelisation.tableauOuvert().moteur.supprimerSelection());
        expect((await signes(page)).map((s) => s.id)).toEqual([dessus]);
        await page.evaluate(() => window.modelisation.tableauOuvert().moteur.annuler());
        expect((await signes(page)).map((s) => s.id)).toEqual([dessus, dessous]);
    });

    test('⭐ « Déverrouiller » libère les signes du schéma ; un seul repris offre « Verrouiller », qui les réunit ; Annuler défait chaque geste', async ({ page }) => {
        const e = erreurs(page);
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        const id = await poser(page, MONTAGE);
        const depart = await unSigne(page, id);
        const boiteDeDepart = await boiteDe(page, id);
        await choisir(page, 'selection');
        // Rien de pris : aucun des deux gestes n'est offert.
        await cliquer(page, depart.x, depart.y + 200);
        expect(await selection(page)).toEqual([]);
        await expect(page.locator('#model-btn-deverrouiller')).toBeHidden();
        await cliquer(page, depart.x, depart.y + 20);
        await expect(page.locator('#model-btn-deverrouiller')).toBeVisible();
        await expect(page.locator('#model-btn-deverrouiller')).toHaveText('Déverrouiller');
        await expect(page.locator('#model-btn-verrouiller')).toBeHidden();
        await page.locator('#model-btn-deverrouiller').click();
        let L = await signes(page);
        expect(L.length).toBe(3);
        expect(L.map((o) => [o.nom, o.b, o.bn, o.bloc])).toEqual([['Rond', id, 'Montage', undefined], ['Boîte', id, 'Montage', undefined], ['Lien', id, 'Montage', undefined]]);

        // Un signe libéré se déplace seul ; les deux autres ne bougent pas.
        const rond = L[0];
        await cliquer(page, rond.x, rond.y);
        expect(await selection(page)).toEqual([rond.id]);
        await expect(page.locator('#model-btn-verrouiller')).toBeVisible();
        await expect(page.locator('#model-btn-verrouiller')).toHaveText('Verrouiller');
        await expect(page.locator('#model-btn-deverrouiller')).toBeHidden();
        await glisser(page, [rond.x, rond.y], [rond.x, rond.y - 120]);
        L = await signes(page);
        expect(Math.abs(L[0].y - rond.y + 120)).toBeLessThan(2);
        expect([L[1].x, L[1].y]).toEqual([depart.x + 100, depart.y]);

        await page.locator('#model-btn-verrouiller').click();
        L = await signes(page);
        expect(L.length).toBe(1);
        expect([L[0].id, L[0].nom, L[0].bloc]).toEqual([id, 'Montage', 1]);
        expect(L[0].pieces.map((p) => p.nom)).toEqual(['Rond', 'Boîte', 'Lien']);
        const reuni = await boiteDe(page, id);
        expect(reuni[1]).toBeLessThan(boiteDeDepart[1] - 100);            // le rond est resté où on l'a mis
        expect(Math.abs(reuni[2] - boiteDeDepart[2])).toBeLessThan(1);

        // Annuler, trois fois : réuni → libérés déplacés → libérés → le schéma du départ.
        const annuler = () => page.evaluate(() => window.modelisation.tableauOuvert().moteur.annuler());
        await annuler();
        expect((await signes(page)).length).toBe(3);
        await annuler();
        await annuler();
        L = await signes(page);
        expect(L.length).toBe(1);
        expect(L[0]).toEqual(depart);
        expect(e).toEqual([]);
    });

    test('⭐ S1 — « Cacher ce qui est écrit » laisse les signes et cache l\'encre ; le signe survit au rechargement', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const tableau = await nouveauTableau(page);
        const id = await poser(page, CARRE);
        const depart = await unSigne(page, id);
        // Un trait à côté du signe.
        await choisir(page, 'stylo');
        await glisser(page, [depart.x - 200, depart.y + 150], [depart.x + 200, depart.y + 150]);
        await expect.poll(() => peint(page, 'encre')).toBeGreaterThan(100);
        const signesPeints = await peint(page, 'images');
        expect(signesPeints).toBeGreaterThan(1000);
        await page.locator('#model-btn-cacher-ecrit').click();
        await expect.poll(() => peint(page, 'encre')).toBe(0);
        expect(await peint(page, 'images')).toBe(signesPeints);
        await page.locator('#model-btn-cacher-ecrit').click();
        await expect.poll(() => peint(page, 'encre')).toBeGreaterThan(100);

        await attendreEnregistre(page);
        const avant = await objets(page);
        await recharger(page);
        await ouvrirLOutil(page);
        const lu = await page.evaluate((t) => window.TableauBlancTableaux.lireContenu('h2027', t), tableau);
        expect(lu.objets).toEqual(avant);
        expect(lu.objets.filter((o) => o.k === 'signe')[0].pieces[1].txt).toBe('H\u2082O');
    });

    test('⭐ le rendu hors écran (petite vue, export) peint le signe : le même dessin que sur le tableau', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const couleurs = await page.evaluate(async (signe) => {
            const contenu = { version: 1, objets: [Object.assign({}, signe, { x: 240, y: 180, s: 2 })] };
            const blob = await window.TableauBlancRendu.enJpeg({ contenu, fond: 'vierge', lireImage: async () => null, largeur: 480, hauteur: 360, sortie: { largeur: 480, hauteur: 360 }, attenteMs: 4000 }, 0.9);
            const image = await createImageBitmap(blob);
            const c = document.createElement('canvas'); c.width = 480; c.height = 360;
            const ctx = c.getContext('2d'); ctx.drawImage(image, 0, 0);
            const d = ctx.getImageData(0, 0, 480, 360).data;
            let rouges = 0, blancs = 0;
            for (let i = 0; i < d.length; i += 4) { if (d[i] > 180 && d[i + 1] < 90 && d[i + 2] < 90) rouges++; else if (d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 240) blancs++; }
            return { rouges, blancs };
        }, CARRE);
        expect(couleurs.rouges).toBeGreaterThan(1000);
        expect(couleurs.blancs).toBeGreaterThan(50000);
    });

    test('⭐ un objet d\'une sorte future, à côté d\'un signe, est gardé tel quel à l\'enregistrement', async ({ page }) => {
        await demarrer(page);
        await ouvrirLOutil(page);
        const tableau = await nouveauTableau(page);
        await poser(page, CARRE);
        await attendreEnregistre(page);
        const futur = { id: 'futur-1', k: 'objet-d-une-version-future', pieces: [{ t: 'inconnue' }], z: 4 };
        await page.evaluate(async ({ t, futur }) => {
            const T = window.TableauBlancTableaux, c = await T.lireContenu('h2027', t);
            c.objets.unshift(futur);
            await db.set(T.cleContenu('h2027', t), c);
            await db.flush();
        }, { t: tableau, futur });
        await recharger(page);
        await ouvrirLOutil(page);
        await page.evaluate((t) => window.modelisation.ouvrirTableauCree(t), tableau);
        await expect.poll(async () => { const o = await ouvert(page); return o ? o.id : null; }).toBe(tableau);
        await poser(page, MONTAGE);
        await attendreEnregistre(page);
        const lu = await page.evaluate((t) => window.TableauBlancTableaux.lireContenu('h2027', t), tableau);
        expect(lu.objets[0]).toEqual(futur);
        expect(lu.objets.filter((o) => o.k === 'signe').length).toBe(2);
    });
});

// BREAK-TESTS (31 déc. 2026), chacun rougit un essai nommé ici — détail au rapport du lot :
//   - `lireFiches` qui réunit les exemples → « n'écrit RIEN » (Vitest) et l'ordre de la fenêtre ;
//   - `estMateriel` sans le signe → « Cacher ce qui est écrit » ; `peindreSigneProche` retiré → « les six exemples » ;
//   - les crans retirés → « tourné par sa poignée ronde » ; ids neufs retirés → « dupliqué ».
