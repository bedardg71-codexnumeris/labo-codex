import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// ANNOTER · LE BLOC DE TEXTE SE MANIE COMME CELUI DU TABLEAU BLANC (Grégoire, 29 déc. 2026).
//
// Ce qui différait : la zone de saisie n'avait que la poignée du navigateur (le doigt ne la prend pas sur l'iPad), elle
// s'ouvrait plus haut que le texte et s'y repliait 16 px plus tôt, Entrée fermait et Échap jetait ce qui était écrit.
// Les coins sont partagés (`coinsDeTexte`, js/annotation-dessin.js).
//
// PROTECTIONS retirées une à une le 29 déc. 2026, chacune rougit :
//   N1 le bord opposé reste en place, à la saisie        → « un coin règle la largeur pendant la saisie »
//   N2 un coin n'est pas un toucher hors de la zone      → même essai
//   N3 le bord opposé et la largeur minimale, Sélection  → « avec Sélection… »
//   N4 le texte se replie au bord de la page             → « au bord droit de la page… »
//   N5 le texte rouvert sort du dessin, pas des données  → « rouvert, le texte reste dans les données… »
//   N6 un coin tiré avec Sélection s'annule et s'enregistre → « avec Sélection… »
//   N7 le cadre s'arrête au bas du texte                   → même essai
//
// LA COPIE DE BANC : la recette de #1123, une image 400 × 600.
const DA = 'TEST1123';
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const patternsAttendus = [
    /version\.json.*access control/i,
    /Cross origin requests are only supported/i,
    /Not allowed to load local resource.*\.(svg|png)/i,
    // Le montage ne configure ni échelle ni grille : les palettes du mode Évaluer le signalent. Ce n'est
    // pas l'objet de cette porte, qui juge le mode et ses palettes, pas le calcul.
    /Aucune échelle de performance configurée/,
    /Grille introuvable ou sans critères/
];

async function monter(page) {
    const suivi = { dialogues: [], erreurs: [] };
    const estAttendue = (m) => patternsAttendus.some((re) => re.test(m));
    page.on('dialog', (d) => { suivi.dialogues.push(d.message()); d.dismiss().catch(() => {}); });
    page.on('pageerror', (e) => { const m = `pageerror: ${e.message}`; if (!estAttendue(m)) suivi.erreurs.push(m); });
    page.on('console', (msg) => {
        if (msg.type() === 'error') { const m = `console.error: ${msg.text()}`; if (!estAttendue(m)) suivi.erreurs.push(m); }
    });

    await page.goto(indexHtml); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.executerActionEval === 'function'
        && window.travauxUI && window.travauxStockage && typeof window.db !== 'undefined');
    await page.evaluate(({ png, da }) => {
        const t = 'test651';
        window.db.setSync('trimestres', [{ id: t, nom: 'Trimestre test', actif: true }]);
        window.db.setSync('trimestreActif', t);
        const coursId = 'cours-651';
        window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Écriture et littérature' }]); // security-ok: fixture de test
        window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: 'GC_651' }); // security-ok: fixture de test
        window.db.setSync('groupeCoursActif', { id: 'GC_651', trimestreId: t });
        window.db.setSync(t + '_groupesCours', [{ id: 'GC_651', trimestreId: t, coursId, groupeNum: '01', pratiqueId: 'sommative', actif: true }]);
        window.db.setSync(window.cle('groupeEtudiants'), [{ da, nom: 'Gagnon', prenom: 'Léa', groupe: '01', coursId }]); // security-ok: fixture de test
        window.db.setSync(window.cle('productions'), [{ id: 'p651-1', titre: 'Analyse 1', type: 'travail', ponderation: 100 }]); // security-ok: fixture de test
        window.db.setSync(window.cle('fichiersTravaux'), [{ // security-ok: fixture de test
            id: 'FT651', etudiantDA: da, productionId: 'p651-1', coursId, groupeCoursId: 'GC_651',
            nomFichier: 'GAGNON_TEST1123_Analyse1.png', typeMIME: 'image/png', tailleFichier: 70, nombrePages: 1,
            stockage: 'indexeddb', thumbnailDataUrl: '', dateImport: '2026-02-01T12:00:00.000Z', dateModification: '2026-02-01T12:00:00.000Z',
            source: 'import-local', importePar: 'single', statut: 'present'
        }]);
        // Une évaluation enregistrée sur cette copie : c'est elle que « Consulter » charge.
        window.db.setSync(window.cle('evaluationsSauvegardees'), [{ // security-ok: fixture de test
            id: 'EVAL651', etudiantDA: da, productionId: 'p651-1', fichierId: 'FT651', statutRemise: 'importe', statutIntegrite: 'recevable',
            criteres: [], noteFinale: 80, dateEvaluation: '2026-02-02T12:00:00.000Z', verrouillee: false
        }]);
        const cv = document.createElement('canvas'); cv.width = 400; cv.height = 600;
        const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, 400, 600);
        const url = cv.toDataURL('image/png'); const b64 = url.split(',')[1];
        const octets = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const copie = new Blob([octets], { type: 'image/png' });
        const original = window.travauxStockage.recupererBlob;
        window.travauxStockage.recupererBlob = async function (id) { return id === 'FT651' ? copie : original.apply(this, arguments); };
    }, { png: PNG, da: DA });
    return suivi;
}

const attendre = (page, ms) => page.evaluate((d) => new Promise((r) => setTimeout(r, d)), ms);
async function ouvrir(page) {
  const suivi = await monter(page);
  await page.evaluate(() => window.afficherSection('evaluations'));
  await page.waitForFunction(() => !!document.querySelector('#section-evaluations.active') && window.travauxUI.getModeCourant() === 'annoter', null, { timeout: 10000 });
  await attendre(page, 400);
  await page.evaluate(() => window.executerActionEval({ value: 'annoter|FT651|p651-1' }));
  await page.waitForFunction(() => !!document.querySelector('#evaluations-annoter.sous-section.active'), null, { timeout: 10000 });
  await attendre(page, 2000);
  await page.evaluate(() => { const o = document.getElementById('overlay-backup-reminder'); if (o) o.remove(); });
  return suivi;
}

const ZONE = '#travaux-texte-inline';
const COINS = '.tableau-coin-texte';
const outil = (page, id) => page.evaluate((id) => window.travauxOutils.setOutilActif(id), id);
const textes = (page) => page.evaluate(() => {
    const s = window.travauxAnnotation.getAnnotationCourante();
    return Object.values((s && s.pages) || {}).flatMap((p) => JSON.parse(JSON.stringify(p.textAnnotations || [])));
});
const canevas = (page) => page.locator('#travaux-canvas-annotation').boundingBox();
/** Un toucher de souris au point (x, y) de la page, en fraction de sa largeur et de sa hauteur. */
async function toucher(page, x, y) {
    const c = await canevas(page);
    await page.mouse.click(c.x + x * c.width, c.y + y * c.height);
}
async function glisser(page, de, a) {
    await page.mouse.move(de[0], de[1]);
    await page.mouse.down();
    await page.mouse.move((de[0] + a[0]) / 2, (de[1] + a[1]) / 2, { steps: 3 });
    await page.mouse.move(a[0], a[1], { steps: 3 });
    await page.mouse.up();
}
/** Tire un coin de la zone de saisie : [0|1, 0|1] = [droite, bas]. */
async function tirer(page, coin, dx) {
    const b = await page.locator(ZONE).boundingBox();
    const x = b.x + coin[0] * b.width, y = b.y + coin[1] * b.height;
    await glisser(page, [x, y], [x + dx, y]);
}
async function preparer(page) {
    const suivi = await ouvrir(page);
    await outil(page, 'texte');
    return suivi;
}

test.describe('Annoter · le texte comme au tableau blanc', () => {
    test('⭐ un coin règle la largeur pendant la saisie : le texte s’y replie, le bord opposé ne bouge pas, Annuler la rend', async ({ page }) => {
        const suivi = await preparer(page);
        await toucher(page, 0.3, 0.3);
        await page.keyboard.type('un deux trois quatre cinq six');
        await expect(page.locator(COINS)).toHaveCount(4);
        const avant = await page.locator(ZONE).boundingBox();
        await tirer(page, [1, 1], -(avant.width - 60));
        await expect(page.locator(ZONE), 'tirer un coin ne ferme pas la saisie').toHaveCount(1);
        const replie = await page.locator(ZONE).boundingBox();
        expect(Math.abs(replie.width - 60)).toBeLessThan(4);
        expect(replie.height).toBeGreaterThan(avant.height * 1.6);
        await page.keyboard.press('Escape');
        await expect(page.locator(COINS)).toHaveCount(0);
        const [t] = await textes(page);
        const c = await canevas(page);
        expect(Math.abs(t.width * c.width - 60)).toBeLessThan(4);
        // Rouvert : la zone est exactement sur le texte, à sa largeur.
        await toucher(page, 0.32, 0.3);
        const ouverte = await page.locator(ZONE).boundingBox();
        expect(Math.abs(ouverte.x - (c.x + t.x * c.width))).toBeLessThan(2);
        expect(Math.abs(ouverte.width - t.width * c.width)).toBeLessThan(4);
        await tirer(page, [0, 0], -40);
        await page.keyboard.press('Escape');
        const [g] = await textes(page);
        expect(Math.abs((g.x - t.x) * c.width + 40)).toBeLessThan(3);
        expect(Math.abs((g.x + g.width) - (t.x + t.width)) * c.width).toBeLessThan(1);
        expect(g.fontSize).toBe(t.fontSize);
        await page.evaluate(() => window.travauxAnnotation.annuler());
        expect(await textes(page)).toEqual([t]);
        expect(suivi.erreurs).toEqual([]);
    });

    test('⭐ avec Sélection : les coins gardent le bord opposé, jamais moins de quarante pixels', async ({ page }) => {
        await preparer(page);
        await page.evaluate(() => window.travauxOutils.setTailleTexte(48));   // une ligne plus haute que la prise d'un coin
        await toucher(page, 0.4, 0.3);
        await page.keyboard.type('un deux');
        await page.keyboard.press('Escape');
        expect((await textes(page))[0].width, 'un mot court ne prend pas toute la place jusqu’au bord de la page').toBeUndefined();
        const c = await canevas(page);
        const boite = async () => { const [t] = await textes(page); const l = await page.evaluate((t) => { const m = document.createElement('canvas').getContext('2d'); m.font = (t.fontSize * document.getElementById('travaux-canvas-annotation').getBoundingClientRect().width / 1000) + 'px sans-serif'; return m.measureText(t.text).width; }, t); const px = t.fontSize * c.width / 1000; return { t, g: c.x + t.x * c.width, d: c.x + t.x * c.width + (t.width ? t.width * c.width : l), h: c.y + t.y * c.height - px }; };
        await outil(page, 'selection');
        await toucher(page, 0.42, 0.3);
        let b = await boite();
        await glisser(page, [b.g, b.h], [b.g - 30, b.h]);
        const large = await boite();
        expect(Math.abs(large.g - (b.g - 30))).toBeLessThan(3);
        expect(Math.abs(large.d - b.d)).toBeLessThan(2);
        // Le cadre s'arrête au bas du texte : le coin du bas à droite se prend là, pas une ligne plus bas.
        await glisser(page, [large.d, large.h + large.t.fontSize * c.width / 1000 * 1.3], [large.d + 30, large.h + 40]);
        expect(Math.abs((await boite()).d - large.d - 30)).toBeLessThan(3);
        expect(Math.abs((await boite()).g - large.g), 'le bloc s’élargit, il ne se déplace pas').toBeLessThan(1);
        await page.evaluate(() => window.travauxAnnotation.annuler());
        expect((await boite()).t, 'Annuler rend la largeur d’avant').toEqual(large.t);
        await toucher(page, 0.42, 0.3);
        // Le coin gauche tiré au-delà du bord droit : quarante pixels, et le bord droit en place.
        await glisser(page, [large.g, large.h], [large.d + 80, large.h]);
        const mini = await boite();
        expect(Math.abs((mini.d - mini.g) - 40)).toBeLessThan(1);
        expect(Math.abs(mini.d - large.d)).toBeLessThan(1);
    });

    test('⭐ au bord droit de la page, un long texte se replie au lieu d’en sortir', async ({ page }) => {
        await preparer(page);
        await toucher(page, 0.3, 0.2);
        await page.keyboard.type('Un commentaire dicté, assez long pour dépasser le bord droit de la page, puis pour continuer encore sur la ligne suivante, et la suivante aussi.');
        await page.keyboard.press('Escape');
        const [t] = await textes(page);
        expect(t.width).toBeGreaterThan(0.3);
        expect(t.x + t.width).toBeLessThanOrEqual(1);
    });

    test('⭐ rouvert, le texte reste dans les données ; vidé, il est retiré, et Annuler le remet', async ({ page }) => {
        await preparer(page);
        await toucher(page, 0.3, 0.3);
        await page.keyboard.type('Bonjour');
        await page.keyboard.press('Escape');
        const depart = await textes(page);
        const encre = () => page.evaluate(() => { const c = document.getElementById('travaux-canvas-annotation'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
        expect(await encre()).toBeGreaterThan(0);
        await toucher(page, 0.32, 0.3);
        await expect(page.locator(ZONE)).toHaveValue('Bonjour');
        expect(await textes(page), 'une sauvegarde en pleine saisie garde le texte').toEqual(depart);
        expect(await encre(), 'il n’est pas peint deux fois').toBe(0);
        await page.locator(ZONE).fill('');
        await page.keyboard.press('Escape');
        expect(await textes(page)).toEqual([]);
        await page.evaluate(() => window.travauxAnnotation.annuler());
        expect(await textes(page)).toEqual(depart);
    });
});
