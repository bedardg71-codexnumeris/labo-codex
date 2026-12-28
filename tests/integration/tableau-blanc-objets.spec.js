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
    return (await ouvert(page)).id;
}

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
    const c = document.querySelectorAll('#model-tableau-scene canvas')[rang];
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

test.describe('tableau blanc · les objets', () => {
    test('exploration', async ({ page }) => {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(String(e)));
        await demarrer(page);
        await ouvrirLOutil(page);
        await nouveauTableau(page);
        await choisir(page, 'rectangle');
        await tracer(page, ligne(100, 100, 300, 200));
        await choisir(page, 'fleche');
        await tracer(page, ligne(350, 100, 550, 180));
        await choisir(page, 'ondule');
        await tracer(page, ligne(350, 250, 550, 250));
        await choisir(page, 'cercle');
        await tracer(page, ligne(600, 100, 720, 220));
        await choisir(page, 'crochet');
        await toucher(page, 150, 300);
        await choisir(page, 'errfr_1');
        await toucher(page, 220, 300);
        await choisir(page, 'texte');
        await toucher(page, 300, 400);
        await page.keyboard.type('Un texte au tableau');
        await choisir(page, 'selection');
        await toucher(page, 200, 150);
        console.log('OBJETS', JSON.stringify((await objets(page)).map((o) => [o.k, o.type || o.text || ''])), 'PRIS', await pris(page), 'ERR', erreurs);
        await page.screenshot({ path: '/tmp/bancs/b2-exploration.png' });
    });
});
