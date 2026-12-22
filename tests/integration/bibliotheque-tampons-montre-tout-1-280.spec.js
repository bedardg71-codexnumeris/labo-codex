import { test, expect } from '@playwright/test';
import { ouvrirCopie, attendre } from './harness/banc-copie-annotation.js';

// ═════════════════════════════════════════════════════════════════════════════════════════════
// LOT 2 DE LA 1.280 (17 déc. 2026) — LA BIBLIOTHÈQUE DE TAMPONS MONTRE TOUT
// Cadrage : plans de travail/CADRAGE-2026-12-17-lot-2-bibliotheque-tampons.md ; rapport :
// plans de travail/RAPPORT-2026-12-17-lot-2-bibliotheque-tampons.md.
//
// Le vrai index.html, une copie fictive dans Annoter, de vrais rechargements de la page.
//   2c  un tampon effacé avant la 1.279 (posé sur la copie, sans définition, son nom et son dessin restés) : au
//       premier chargement il est « retrouvé », de nouveau peint sur la copie, montré dans la bibliothèque sous
//       « Retrouvés », et « Utiliser dans ma palette » le remet ;
//   2d  la copie exportée avant la 1.279 reçoit son figé ; changer les réglages ensuite ne change plus ce qu'elle montre ;
//       un second chargement n'écrit rien et ne notifie rien ;
//   2b  #1166 : un tampon importé, « utilisé », arrive dans la palette avec son dessin, et le garde au rechargement.
// La fenêtre elle-même (colonnes, mots, ⋮) : bibliotheque-deux-colonnes-1158.spec.js.
// Noms fictifs ; images fabriquées ici (des carrés de couleur).
// ═════════════════════════════════════════════════════════════════════════════════════════════

const SEL = '#modalBibliothequeTampons';
const TEMOIN = '_migration_tampons_stock_1280';

/** Le stock d'avant la 1.279 : T_PERDU posé sur la copie exportée, sa définition effacée, son nom et son dessin restés. */
async function installerLeStock(page) {
    await ouvrirCopie(page);
    return page.evaluate(async ({ TEMOIN }) => {
        const carre = (couleur) => { const c = document.createElement('canvas'); c.width = 24; c.height = 24; const x = c.getContext('2d'); x.fillStyle = couleur; x.fillRect(0, 0, 24, 24); return c.toDataURL('image/png'); };
        const images = { A: carre('#336699'), B: carre('#339933') };
        window.db.setSync('tamponsPersonnalises', null);
        window.db.setSync('personnalisationObservations', { T_PERDU: { nom: 'Geste perdu', imageBase64: images.A } });
        window.db.setSync('retroactionsObservations', { T_PERDU: 'La phrase du geste perdu.' });
        window.travauxStockage.sauvegarderAnnotationFichier({
            id: 'ANN_BANC_2', fichierId: 'FT651', etudiantDA: 'TEST1209', productionId: 'p651-1', version: 1,
            pages: { 0: { strokes: [], shapes: [], textAnnotations: [],
                stickers: [{ id: 'STK_1', autocollantId: 'T_PERDU', x: 0.2, y: 0.2, width: 0.1, height: 0.07 }] } }
        }, { discret: true });
        const fichiers = window.db.getSync(window.cle('fichiersTravaux'), []);
        fichiers[0].blobStatut = 'exporte';
        fichiers[0].dateExport = '2026-11-20T15:00:00.000Z';
        delete fichiers[0].tamponsFiges;
        window.db.setSync(window.cle('fichiersTravaux'), fichiers);   // security-ok: fixture de test
        window.db.setSync(TEMOIN, null);   // comme un appareil qui n'a jamais chargé la 1.280
        await window.db.flush();
        return images;
    }, { TEMOIN });
}

/** Un vrai rechargement, la base laissée telle quelle (le harnais la réécrirait), puis la copie rouverte dans Annoter. */
async function recharger(page, attendu) {
    await page.evaluate(() => window.db.flush());
    await page.reload();
    await page.waitForFunction(() => typeof window.executerActionEval === 'function'
        && window.travauxUI && window.travauxStockage && typeof window.db !== 'undefined' && window.dbReady && window.demarrageTermine === true);
    if (attendu) await expect(page.getByText(attendu, { exact: true })).toBeVisible({ timeout: 10000 });
    await page.evaluate(async () => {
        const cv = document.createElement('canvas'); cv.width = 400; cv.height = 600;
        const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, 400, 600);
        const copie = await new Promise((r) => cv.toBlob(r, 'image/png'));
        const original = window.travauxStockage.recupererBlob;
        window.travauxStockage.recupererBlob = async function (id) { return id === 'FT651' ? copie : original.apply(this, arguments); };
        window.afficherSection('evaluations');
    });
    await page.waitForFunction(() => !!document.querySelector('#section-evaluations.active') && window.travauxUI.getModeCourant() === 'annoter', null, { timeout: 10000 });
    await attendre(page, 400);
    await page.evaluate(() => window.executerActionEval({ value: 'annoter|FT651|p651-1' }));
    await page.waitForFunction(() => !!document.querySelector('#evaluations-annoter.sous-section.active'), null, { timeout: 10000 });
    await attendre(page, 2000);
    await page.evaluate(() => { const o = document.getElementById('overlay-backup-reminder'); if (o) o.remove(); });
}

/** Les images dessinées pendant le rendu de la copie à l'écran. */
const peint = (page) => page.evaluate(() => {
    const vues = [];
    const origine = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (img) {
        if (img && img.tagName === 'IMG') vues.push(img.src);
        return origine.apply(this, arguments);
    };
    try { window.travauxAnnotation.reRendreAnnotations(); } finally { CanvasRenderingContext2D.prototype.drawImage = origine; }
    return vues;
});

const enBase = (page) => page.evaluate((TEMOIN) => ({
    temoin: window.db.getSync(TEMOIN, null),
    definitions: window.db.getSync('tamponsPersonnalises', null),
    pers: window.db.getSync('personnalisationObservations', null),
    fichiers: window.db.getSync(window.cle('fichiersTravaux'), null),
    fige: window.travauxStockage.obtenirTamponsFiges('FT651')
}), TEMOIN);

const colonne = (page, cle) => page.locator(SEL + ' .biblio2-panneau--' + cle);
const rangee = (page, cle, nom) => colonne(page, cle).locator('.biblio2-liste').first().locator(':scope > .biblio2-rangee')
    .filter({ has: page.locator('.biblio2-rangee-nom', { hasText: new RegExp('^▶?\\s*' + nom + '$') }) });
const ouvrirBibliotheque = async (page) => {
    await page.evaluate(() => window.tamponsBibliotheque.afficherBibliothequeTampons());
    await expect(page.locator(SEL + ' .biblio2-fenetre')).toBeVisible();
};

test.describe('Lot 2 (1.280) — le stock d\'avant la 1.279, repris au premier chargement', () => {
    test.beforeEach(({ page }) => { page.setDefaultTimeout(20000); });

    test('2c : le tampon effacé est retrouvé, de nouveau peint, montré sous « Retrouvés », et « Utiliser » le remet', async ({ page }) => {
        test.setTimeout(120000);
        const images = await installerLeStock(page);
        // Avant la reprise (l'état d'un appareil en 1.279) : rien ne le définit.
        expect((await enBase(page)).definitions).toBeNull();

        await recharger(page, 'Un tampon retrouvé');
        const base = await enBase(page);
        expect(base.temoin).toBe(true);
        expect(base.definitions).toEqual([{ id: 'T_PERDU', nom: 'Geste perdu', categorie: 'retrouves', nomCategorie: 'Retrouvés', retire: true }]);
        expect(base.pers, 'son nom et son dessin ne sont pas réécrits').toEqual({ T_PERDU: { nom: 'Geste perdu', imageBase64: images.A } });
        expect(await peint(page), 'il est de nouveau peint sur la copie').toContain(images.A);
        const palette = await page.evaluate(() => [...document.querySelectorAll('.travaux-autocollant-item')].map((t) => t.dataset.param));
        expect(palette.length, 'la palette d\'Annoter est là').toBeGreaterThan(5);
        expect(palette, 'retiré de la palette').not.toContain('T_PERDU');

        await ouvrirBibliotheque(page);
        await expect(rangee(page, 'trimestre', 'Geste perdu')).toHaveCount(0);
        const retrouve = rangee(page, 'bibliotheque', 'Geste perdu');
        await expect(retrouve).toHaveCount(1);
        await expect(retrouve.locator('.biblio2-rangee-meta')).toHaveText('Retiré de ta palette');
        const groupes = await colonne(page, 'bibliotheque').locator('.biblio2-groupe .biblio2-intertitre').allTextContents();
        expect(groupes[groupes.length - 1], 'la catégorie « Retrouvés », après celles de la palette').toBe('Retrouvés');
        await retrouve.locator('.biblio2-passage').click();
        await expect(rangee(page, 'trimestre', 'Geste perdu')).toHaveCount(1);
        await expect(rangee(page, 'bibliotheque', 'Geste perdu').locator('.biblio2-etat')).toHaveText('✓ Déjà dans ta palette');
        expect((await enBase(page)).definitions).toEqual([{ id: 'T_PERDU', nom: 'Geste perdu', categorie: 'observations' }]);
        await expect(page.locator('.travaux-autocollant-item[data-param="T_PERDU"]').first(), 'la palette d\'Annoter l\'offre').toHaveCount(1);
    });

    test('2d : la copie exportée reçoit son figé, ne suit plus les réglages ; un second chargement n\'écrit rien', async ({ page }) => {
        test.setTimeout(120000);
        const images = await installerLeStock(page);
        await recharger(page, 'Un tampon retrouvé');
        const base = await enBase(page);
        expect(base.fige).toEqual({ date: '2026-11-20T15:00:00.000Z', tampons: { T_PERDU: {
            nom: 'Geste perdu', phrase: 'La phrase du geste perdu.', categorie: 'autres', nomCategorie: 'Autres tampons', image: images.A, figeLe: '2026-11-20T15:00:00.000Z' } } });

        // Les réglages changent : la copie exportée garde ce qu'elle montrait.
        await page.evaluate(async (images) => {
            window.db.setSync('personnalisationObservations', { T_PERDU: { nom: 'Nom changé', imageBase64: images.B } });
            window.db.setSync('retroactionsObservations', { T_PERDU: 'Phrase changée.' });
            window.travauxOutils.rechargerTamponsPersonnalises();
            await window.db.flush();
        }, images);
        const vues = await peint(page);
        expect(vues).toContain(images.A);
        expect(vues).not.toContain(images.B);
        const lu = await page.evaluate(() => window.travauxOutils.observationsDesTampons({ T_PERDU: 1 }, window.travauxStockage.obtenirTamponsFiges('FT651')));
        expect(lu).toEqual([{ id: 'autres', nom: 'Autres tampons', tampons: [{ id: 'T_PERDU', nom: 'Geste perdu', texte: 'La phrase du geste perdu.', nombre: 1 }] }]);

        // Second chargement : ni écriture, ni notification.
        const avant = JSON.stringify(await enBase(page));
        await recharger(page);
        await expect(page.getByText('Un tampon retrouvé', { exact: true })).toHaveCount(0);
        expect(JSON.stringify(await enBase(page))).toBe(avant);
    });
});

test.describe('Lot 2 (1.280) — #1166 : le dessin d\'un tampon venu de la bibliothèque', () => {
    test('« Utiliser dans ma palette » : la palette le montre avec son dessin, et le garde au rechargement', async ({ page }) => {
        test.setTimeout(120000);
        page.setDefaultTimeout(20000);
        await ouvrirCopie(page);
        const png = await page.evaluate(async () => {
            const c = document.createElement('canvas'); c.width = 24; c.height = 24; const x = c.getContext('2d'); x.fillStyle = '#993366'; x.fillRect(0, 0, 24, 24);
            const png = c.toDataURL('image/png');
            await window.tamponsBibliotheque.importerDansBibliotheque([{ id: 'T_IMPORTE', nom: 'Geste importé', categorie: 'observations', custom: true, imageBase64: png }]);
            return png;
        });
        await ouvrirBibliotheque(page);
        await rangee(page, 'bibliotheque', 'Geste importé').locator('.biblio2-passage').click();
        await expect(rangee(page, 'trimestre', 'Geste importé')).toHaveCount(1);
        const lire = () => page.evaluate(() => ({
            pers: (window.db.getSync('personnalisationObservations', null) || {}).T_IMPORTE || null,
            perdues: window.db.getSync('tamponsImages', null),
            image: (window.travauxOutils.obtenirImageAutocollant('T_IMPORTE') || {}).src || '',
            tuile: (() => { const t = document.querySelector('.travaux-autocollant-item[data-param="T_IMPORTE"] img'); return t ? t.getAttribute('src') : null; })()
        }));
        let r = await lire();
        expect(r.pers).toEqual({ imageBase64: png });
        expect(r.perdues, '`tamponsImages` n\'est plus écrit').toBeNull();
        expect(r.image).toBe(png);
        expect(r.tuile, 'la tuile de la palette porte le dessin, pas « ? »').toBe(png);
        await page.keyboard.press('Escape');

        await recharger(page);
        r = await lire();
        expect(r.image).toBe(png);
        expect(r.tuile).toBe(png);
    });
});
