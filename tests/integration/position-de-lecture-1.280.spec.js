import { test, expect } from '@playwright/test';
import { ouvrirCopie, attendre } from './harness/banc-copie-annotation.js';

// LA POSITION DE LECTURE (1.280, lot 1 ; demande de Grégoire du 17 déc. 2026).
//
// « Quand je passe d'une page à l'autre dans le travail d'un élève, la position du fichier dans la visionneuse persiste. »
// Avant : chaque changement de page recentrait la page (`recentrerVue`), chaque changement d'élève rouvrait la copie en
// haut de la page 1 au zoom de départ, et Annoter ↔ Évaluer remontait en haut. Cadrage approuvé (option B) :
//   - chaque page d'une copie retrouve l'endroit où on l'avait quittée ; une page jamais vue montre son haut ;
//   - chaque copie retrouve sa page, son endroit et son zoom choisi à la main ;
//   - Annoter ↔ Évaluer garde l'endroit de la page en cours ;
//   - le temps de la séance seulement.
//
// Le banc : deux copies PDF de deux pages hautes (400 × 1600), deux élèves fictifs. L'endroit se mesure en FRACTION de la
// page qui se trouve en haut du cadre : c'est ce que l'œil retrouve, quel que soit le zoom.

const TOLERANCE = 0.01; // un centième de la hauteur de la page

/** Ajoute au banc deux copies PDF de deux pages, pour deux élèves. */
async function poserDeuxCopiesPdf(page) {
    await page.evaluate(() => {
        const fabriquer = (mot) => {
            const doc = new window.jspdf.jsPDF({ unit: 'pt', format: [400, 1600] });
            for (let p = 1; p <= 2; p++) {
                if (p > 1) doc.addPage([400, 1600]);
                for (let y = 100; y < 1600; y += 100) doc.text(mot + ' page ' + p + ' ligne ' + y, 40, y);
            }
            return doc.output('blob');
        };
        const copies = { FTPOSA: fabriquer('Condor'), FTPOSB: fabriquer('Loutre') };
        const fiches = window.db.getSync(window.cle('fichiersTravaux'), []);
        const modele = fiches[0];
        const eleves = window.db.getSync(window.cle('groupeEtudiants'), []);
        eleves.push({ da: 'TEST1280', nom: 'Patiente', prenom: 'Loutre', groupe: '01', coursId: modele.coursId }); // security-ok: fixture de test
        window.db.setSync(window.cle('groupeEtudiants'), eleves);
        [['FTPOSA', modele.etudiantDA], ['FTPOSB', 'TEST1280']].forEach(([id, da]) => {
            fiches.push(Object.assign({}, modele, { id, etudiantDA: da, nomFichier: id + '.pdf', typeMIME: 'application/pdf', nombrePages: 2 })); // security-ok: fixture de test
        });
        window.db.setSync(window.cle('fichiersTravaux'), fiches);
        const original = window.travauxStockage.recupererBlob;
        window.travauxStockage.recupererBlob = async function (id) { return copies[id] || original.apply(this, arguments); };
    });
}

const ouvrir = async (page, id) => {
    await page.evaluate((f) => window.travauxUI.ouvrirFichier(f), id);
    await page.waitForFunction((f) => { const a = window.travauxVisionneuse.getFichierActuel(); return a && a.id === f; }, id, { timeout: 10000 });
    await attendre(page, 900); // le rendu, puis le replacement d'après la transition du panneau (350 ms)
};

/** Où en est la lecture : la page, le zoom, et la fraction de la page qui se trouve en haut du cadre. */
const lecture = (page) => page.evaluate(() => {
    const c = document.getElementById('travaux-canvas-container');
    const k = document.getElementById('travaux-canvas-document').getBoundingClientRect();
    const r = c.getBoundingClientRect();
    return { page: window.travauxVisionneuse.getPageActuelle(), zoom: window.travauxVisionneuse.getZoomActuel(),
        mode: window.travauxVisionneuse.getModeZoom(), fy: (r.top - k.top) / k.height, defile: c.scrollHeight - c.clientHeight };
});

/** Descend dans la page jusqu'à ce que la fraction `fy` de sa hauteur soit en haut du cadre. */
const lireA = (page, fy) => page.evaluate((f) => {
    const c = document.getElementById('travaux-canvas-container');
    const k = document.getElementById('travaux-canvas-document').getBoundingClientRect();
    c.scrollTop += (k.top - c.getBoundingClientRect().top) + f * k.height;
}, fy);

const versPage = async (page, action) => {
    await page.evaluate((a) => window.travauxVisionneuse[a](), action);
    await attendre(page, 500);
};

const zoomer = async (page) => {
    await page.evaluate(() => window.travauxVisionneuse.setZoomManuel(1.5));
    await attendre(page, 400);
};

test.describe('Position de lecture dans la visionneuse (1.280, lot 1)', () => {
    test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: 1180, height: 820 });
        await ouvrirCopie(page);
        await poserDeuxCopiesPdf(page);
        await ouvrir(page, 'FTPOSA');
        await zoomer(page);
    });

    test('d’une page à l’autre : chaque page retrouve l’endroit où on l’avait quittée, une page jamais vue montre son haut', async ({ page }) => {
        expect((await lecture(page)).defile).toBeGreaterThan(400); // témoin : la page dépasse le cadre, il y a de quoi défiler
        await lireA(page, 0.6);
        expect(Math.abs((await lecture(page)).fy - 0.6)).toBeLessThanOrEqual(TOLERANCE);

        await versPage(page, 'pageSuivante');
        let m = await lecture(page);
        expect(m.page).toBe(2);
        expect(Math.abs(m.fy)).toBeLessThanOrEqual(0.03); // jamais vue : son haut (et non son milieu)

        await lireA(page, 0.25);
        await versPage(page, 'pagePrecedente');
        m = await lecture(page);
        expect(m.page).toBe(1);
        expect(Math.abs(m.fy - 0.6)).toBeLessThanOrEqual(TOLERANCE);

        await versPage(page, 'pageSuivante');
        m = await lecture(page);
        expect(m.page).toBe(2);
        expect(Math.abs(m.fy - 0.25)).toBeLessThanOrEqual(TOLERANCE);
    });

    test('l’endroit reste juste quand le zoom change entre-temps', async ({ page }) => {
        await lireA(page, 0.6);
        await versPage(page, 'pageSuivante');
        await page.evaluate(() => window.travauxVisionneuse.setZoomManuel(2));
        await attendre(page, 400);
        await versPage(page, 'pagePrecedente');
        const m = await lecture(page);
        expect(m.zoom).toBe(2);
        expect(Math.abs(m.fy - 0.6)).toBeLessThanOrEqual(TOLERANCE);
    });

    test('d’un élève à l’autre : chaque copie retrouve sa page, son endroit et son zoom', async ({ page }) => {
        await versPage(page, 'pageSuivante');
        await lireA(page, 0.4);

        await ouvrir(page, 'FTPOSB');
        let m = await lecture(page);
        expect(m.page).toBe(1); // première ouverture : haut de la page 1, au zoom de départ
        expect(m.mode).not.toBe('manual');
        expect(Math.abs(m.fy)).toBeLessThanOrEqual(0.03);
        await zoomer(page);
        await page.evaluate(() => window.travauxVisionneuse.setZoomManuel(1.2));
        await attendre(page, 400);
        await lireA(page, 0.7);

        await ouvrir(page, 'FTPOSA');
        m = await lecture(page);
        expect(m.page).toBe(2);
        expect(m.zoom).toBe(1.5);
        expect(Math.abs(m.fy - 0.4)).toBeLessThanOrEqual(TOLERANCE);

        await ouvrir(page, 'FTPOSB');
        m = await lecture(page);
        expect(m.page).toBe(1);
        expect(m.zoom).toBe(1.2);
        expect(Math.abs(m.fy - 0.7)).toBeLessThanOrEqual(TOLERANCE);
    });

    test('Annoter ↔ Évaluer garde l’endroit et le zoom de la page en cours', async ({ page }) => {
        await versPage(page, 'pageSuivante');
        await lireA(page, 0.5);

        await page.evaluate(() => window.travauxUI.basculerMode('evaluer'));
        await page.waitForFunction(() => window.travauxUI.getModeCourant() === 'evaluer', null, { timeout: 10000 });
        await attendre(page, 800);
        let m = await lecture(page);
        expect(m.page).toBe(2);
        expect(m.zoom).toBe(1.5);
        expect(Math.abs(m.fy - 0.5)).toBeLessThanOrEqual(TOLERANCE);

        await page.evaluate(() => window.travauxUI.basculerMode('annoter'));
        await attendre(page, 800);
        m = await lecture(page);
        expect(m.page).toBe(2);
        expect(Math.abs(m.fy - 0.5)).toBeLessThanOrEqual(TOLERANCE);
    });

    test('zoom à la main, haut de la page en vue sous une marge : d’un mode à l’autre, la page ne remonte pas', async ({ page }) => {
        // Retour de Grégoire (17 déc. 2026, captures) : à 151 %, la page posée plus bas que le bord du cadre remontait de
        // cette marge en passant à Évaluer, et y restait au retour en Annoter.
        const haut = () => page.evaluate(() => {
            const c = document.getElementById('travaux-canvas-container');
            return Math.round(document.getElementById('travaux-canvas-document').getBoundingClientRect().top - c.getBoundingClientRect().top);
        });
        await page.evaluate(() => { document.getElementById('travaux-canvas-container').scrollTop = 0; });
        const avant = await haut();
        expect(avant).toBeGreaterThan(8); // témoin : il y a une marge au-dessus de la page

        await page.evaluate(() => window.travauxUI.basculerMode('evaluer'));
        await page.waitForFunction(() => window.travauxUI.getModeCourant() === 'evaluer', null, { timeout: 10000 });
        await attendre(page, 800);
        expect(Math.abs((await haut()) - avant)).toBeLessThanOrEqual(1);

        await page.evaluate(() => window.travauxUI.basculerMode('annoter'));
        await attendre(page, 800);
        expect(Math.abs((await haut()) - avant)).toBeLessThanOrEqual(1);

        await versPage(page, 'pageSuivante');
        await versPage(page, 'pagePrecedente');
        expect(Math.abs((await haut()) - avant)).toBeLessThanOrEqual(1);
    });

    test('sans avoir zoomé, copie déplacée : d’un mode à l’autre, ni le zoom ni la place ne changent', async ({ page }) => {
        // Retour de Grégoire (17 déc. 2026, iPad) : la copie ajustée à sa hauteur, déplacée à la main, passait de 88 % à
        // 77 % et se recentrait en passant à Évaluer : le changement de mode la recadrait à sa hauteur.
        const place = () => page.evaluate(() => {
            const c = document.getElementById('travaux-canvas-container');
            const k = document.getElementById('travaux-canvas-document').getBoundingClientRect();
            const r = c.getBoundingClientRect();
            return { x: Math.round(k.left - r.left), y: Math.round(k.top - r.top), largeur: Math.round(k.width), mode: window.travauxVisionneuse.getModeZoom() };
        });
        await page.evaluate(() => window.travauxVisionneuse.zoomPleineHauteur());
        await attendre(page, 400);
        // Comme sur l'iPad, la hauteur d'ajustement n'est plus celle de l'ouverture (là-bas : la page a défilé ; ici : la
        // zone du document raccourcie à la main). Un recadrage changerait le zoom.
        const largeurAjustee = (await place()).largeur;
        await page.evaluate(() => { const z = document.getElementById('travaux-conteneur-document'); z.style.height = (z.clientHeight - 150) + 'px'; z.style.flex = 'none'; });
        await attendre(page, 300);
        expect((await place()).largeur).toBe(largeurAjustee); // témoin : rien n'a recadré la copie d'office
        await page.evaluate(() => { const c = document.getElementById('travaux-canvas-container'); c.scrollLeft += 130; c.scrollTop = Math.max(0, c.scrollTop - 60); });
        const avant = await place();
        expect(avant.mode).toBe('fit-height');
        expect(avant.y).toBeGreaterThan(8); // témoin : une marge au-dessus de la page

        await page.evaluate(() => window.travauxUI.basculerMode('evaluer'));
        await page.waitForFunction(() => window.travauxUI.getModeCourant() === 'evaluer', null, { timeout: 10000 });
        await attendre(page, 800);
        expect(await place()).toEqual(avant);

        await page.evaluate(() => window.travauxUI.basculerMode('annoter'));
        await attendre(page, 800);
        expect(await place()).toEqual(avant);
    });

    test('la mémoire est celle de la séance : rien n’est écrit chez l’utilisateur', async ({ page }) => {
        // 1.307 : les écrans récents de « Tes outils » s'écrivent d'eux-mêmes après cinq secondes d'affichage ; ce n'est pas une écriture du geste
        const avant = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => k !== 'laboCodex.outilsRecents').sort()));
        await lireA(page, 0.6);
        await versPage(page, 'pageSuivante');
        await ouvrir(page, 'FTPOSB');
        const apres = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => k !== 'laboCodex.outilsRecents').sort()));
        expect(apres).toBe(avant);
    });
});
