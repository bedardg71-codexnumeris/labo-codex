import { test, expect } from '@playwright/test';
import { ouvrirCopie, attendre } from './harness/banc-copie-annotation.js';

// ══════════════════════════════════════════════════════════════════════════════════════
// LOT T DE LA 1.279 (17 déc. 2026) — UN TAMPON N'EST PLUS EFFACÉ, ET IL EST FIGÉ À L'EXPORT DU PDF
// Consigne : plans de travail/CONSIGNE-2026-12-17-lots-1.279.md (lot T) ; rapport :
// plans de travail/RAPPORT-2026-12-17-lot-T-tampons.md.
//
// Le vrai index.html, une copie fictive dans Annoter, de vrais rechargements de la page.
//   T1  supprimer un tampon à soi, supprimer sa catégorie, « Réinitialiser » : après rechargement, le tampon reste
//       peint sur la copie (écran, PDF) et lu dans la rétroaction ; il est sorti de la palette et de la fenêtre.
//   T2  copie exportée : renommer, changer le dessin et la phrase → rien ne bouge (écran, PDF régénéré, synthèse,
//       rétroaction) ; copie verrouillée non exportée → tout suit ; ré-export (S4) ; le figé voyage par le codex.
//
// « PEINT » se lit ici par ce que le canevas reçoit : chaque image dessinée (`drawImage`) pendant le rendu de la copie
// à l'écran (`reRendreAnnotations`) et pendant la fabrication du PDF (`genererDocPDF`), reconnue par sa donnée.
// Noms fictifs ; images fabriquées ici (deux carrés de couleur).
// ══════════════════════════════════════════════════════════════════════════════════════

const CAT = 'cat_banc_t';

/** L'espace de départ : deux tampons à soi (un carré bleu, un carré rouge) dans une catégorie à soi ; T_UN posé sur la copie. */
async function installer(page, options = {}) {
    await ouvrirCopie(page);
    const images = await page.evaluate(async ({ CAT, poses }) => {
        const carre = (couleur) => { const c = document.createElement('canvas'); c.width = 24; c.height = 24; const x = c.getContext('2d'); x.fillStyle = couleur; x.fillRect(0, 0, 24, 24); return c.toDataURL('image/png'); };
        const images = { A: carre('#336699'), B: carre('#993333'), C: carre('#339933') };
        window.db.setSync('categoriesPerso', [{ id: CAT, nom: 'Gestes du banc' }]);
        window.db.setSync('nomsCategoriesTampons', { [CAT]: 'Gestes du banc' });   // la fenêtre écrit les deux
        window.db.setSync('tamponsPersonnalises', [{ id: 'T_UN', nom: 'Geste un', categorie: CAT }, { id: 'T_DEUX', nom: 'Geste deux', categorie: CAT }]);
        window.db.setSync('personnalisationObservations', { T_UN: { nom: 'Geste un', imageBase64: images.A }, T_DEUX: { nom: 'Geste deux', imageBase64: images.B } });
        window.db.setSync('retroactionsObservations', { T_UN: 'La phrase du geste un.', T_DEUX: 'La phrase du geste deux.' });
        window.travauxStockage.sauvegarderAnnotationFichier({
            id: 'ANN_BANC_T', fichierId: 'FT651', etudiantDA: 'TEST1209', productionId: 'p651-1', version: 1,
            pages: { 0: { strokes: [], shapes: [], textAnnotations: [],
                stickers: poses.map((id, i) => ({ id: 'STK_' + (i + 1), autocollantId: id, x: 0.2 + i * 0.2, y: 0.2, width: 0.1, height: 0.07 })) } }
        }, { discret: true });
        await window.db.flush();
        return images;
    }, { CAT, poses: options.poses || ['T_UN'] });
    await ouvrirCopie(page);   // la page est rechargée : la copie s'ouvre avec ses tampons
    return images;
}

/**
 * Un vrai rechargement de la page, puis la copie rouverte dans Annoter. Le harnais (`ouvrirCopie`) réécrit la liste des
 * copies et l'évaluation à chaque montage : il effacerait le figé et le verrou que ce banc vient d'écrire. Ici, la base
 * est laissée telle quelle ; seule la copie servie (une image fabriquée) est reposée, comme le fait le harnais.
 */
const recharger = async (page) => {
    await page.evaluate(() => window.db.flush());
    await page.reload(); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.executerActionEval === 'function'
        && window.travauxUI && window.travauxStockage && typeof window.db !== 'undefined');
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
};

/** Les images dessinées pendant le rendu de la copie à l'écran, ou pendant la fabrication de son PDF. */
const dessine = (page, ou) => page.evaluate(async (ou) => {
    const vues = [];
    const origine = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (img) {
        if (img && img.tagName === 'IMG') vues.push(img.src);
        return origine.apply(this, arguments);
    };
    try {
        if (ou === 'ecran') window.travauxAnnotation.reRendreAnnotations();
        else await window.travauxExportPDF.genererDocPDF('FT651');
    } finally { CanvasRenderingContext2D.prototype.drawImage = origine; }
    return vues;
}, ou);

/** Ce que l'élève lit des tampons de la copie : la rétroaction spécifique (écran) et la synthèse (PDF). */
const lectures = (page) => page.evaluate(() => {
    const fichier = window.travauxStockage.obtenirFichierParId('FT651');
    const annotation = window.travauxStockage.obtenirAnnotationFichier('FT651');
    const evaluation = (window.db.getSync(window.cle('evaluationsSauvegardees'), []) || [])[0];
    const stamps = window.syntheseRetroactionData.construireFeedback(evaluation, fichier, annotation).stamps;
    // La vue « Spécifique » de la rétroaction, par son vrai bouton de vue (`basculerVueRetroaction`).
    window.basculerVueRetroaction('specifique');
    const specifique = document.getElementById('contenuRetroSpecifique');
    const texte = specifique ? specifique.textContent : null;
    window.basculerVueRetroaction('generale');
    return {
        synthese: stamps.map((c) => ({ categorie: c.nom, tampons: c.items.map((t) => ({ nom: t.nom, phrase: t.comment })) })),
        specifique: texte
    };
});

const palette = (page) => page.evaluate(() => {
    const html = document.createElement('div');
    html.innerHTML = window.travauxOutils.genererContenuTampons ? window.travauxOutils.genererContenuTampons() : '';
    const dansLeDom = [...document.querySelectorAll('.travaux-autocollant-item')].map((t) => t.dataset.param);
    return [...new Set(dansLeDom.concat([...html.querySelectorAll('.travaux-autocollant-item')].map((t) => t.dataset.param)))];
});

const enBase = (page) => page.evaluate(() => ({
    definitions: (window.db.getSync('tamponsPersonnalises', null) || []),
    // Le retrait est noté sur la définition (`retire`) : il voyage avec le codex.
    masques: (window.db.getSync('tamponsPersonnalises', null) || []).filter((c) => c.retire === true).map((c) => c.id),
    fige: window.travauxStockage.obtenirTamponsFiges ? window.travauxStockage.obtenirTamponsFiges('FT651') : undefined
}));

/** Après l'export : le nom, le dessin et la phrase de T_UN changent dans les réglages. */
const changerLesReglages = (page, images) => page.evaluate(async (images) => {
    const pers = window.db.getSync('personnalisationObservations', null) || {};
    pers.T_UN = { nom: 'Nom changé', imageBase64: images.C };
    window.db.setSync('personnalisationObservations', pers);
    const phrases = window.db.getSync('retroactionsObservations', null) || {};
    phrases.T_UN = 'Phrase changée.';
    window.db.setSync('retroactionsObservations', phrases);
    window.db.setSync('nomsCategoriesTampons', Object.assign({}, window.db.getSync('nomsCategoriesTampons', null) || {}, { cat_banc_t: 'Catégorie renommée' }));
    window.travauxOutils.rechargerTamponsPersonnalises();
    await window.db.flush();
}, images);

test.describe('Lot T (1.279) — T1 : un tampon supprimé n\'est plus effacé', () => {
    test.beforeEach(({ page }) => { page.setDefaultTimeout(20000); });

    test('« Supprimer » dans la fenêtre des tampons, puis recharger : il reste peint (écran, PDF) et lu ; il a quitté la palette', async ({ page }) => {
        const images = await installer(page);
        expect(await dessine(page, 'ecran'), 'témoin : avant le geste, il est peint').toContain(images.A);

        await page.evaluate(() => {
            window.travauxOutils.ouvrirEditionRetroObservations();
            window.travauxOutils.supprimerTamponRetroObs('T_UN');
            window.travauxOutils.enregistrerRetroObservations();
        });
        await recharger(page);

        expect(await dessine(page, 'ecran'), 'à l\'écran, après rechargement').toContain(images.A);
        expect(await dessine(page, 'pdf'), 'au PDF, après rechargement').toContain(images.A);
        const lu = await lectures(page);
        expect(lu.synthese).toEqual([{ categorie: 'Gestes du banc', tampons: [{ nom: 'Geste un', phrase: 'La phrase du geste un.' }] }]);
        expect(lu.specifique).toContain('Geste un');
        expect(lu.specifique).toContain('La phrase du geste un.');

        const base = await enBase(page);
        expect(base.definitions.map((c) => c.id).sort(), 'sa définition reste en base').toEqual(['T_DEUX', 'T_UN']);
        expect(base.masques, 'il est masqué').toContain('T_UN');
        const offerts = await palette(page);
        expect(offerts, 'la palette ne l\'offre plus').not.toContain('T_UN');
        expect(offerts, 'témoin : l\'autre y est').toContain('T_DEUX');
        const rangees = await page.evaluate(() => {
            window.travauxOutils.ouvrirEditionRetroObservations();
            return ['T_UN', 'T_DEUX'].map((id) => !!document.querySelector('#modal-retro-observations [data-obs-id="' + id + '"]'));
        });
        expect(rangees, 'la fenêtre des tampons ne le montre plus').toEqual([false, true]);

        // Réenregistrer la fenêtre (sans y toucher) ne le fait ni revenir ni disparaître.
        await page.evaluate(() => window.travauxOutils.enregistrerRetroObservations());
        await recharger(page);
        const apres = await enBase(page);
        expect(apres.definitions.map((c) => c.id).sort()).toEqual(['T_DEUX', 'T_UN']);
        expect(apres.masques).toContain('T_UN');
        expect(await dessine(page, 'ecran')).toContain(images.A);
        expect((await lectures(page)).synthese[0].tampons[0].phrase, 'sa phrase survit à un réenregistrement').toBe('La phrase du geste un.');
    });

    test('supprimer sa catégorie : ses tampons restent peints et lus, sous le nom de leur catégorie d\'alors', async ({ page }) => {
        const images = await installer(page, { poses: ['T_UN', 'T_DEUX'] });
        await page.evaluate((CAT) => {
            window.travauxOutils.ouvrirEditionRetroObservations();
            window.travauxOutils.supprimerCategorieRetroObs(CAT);
            window.travauxOutils.enregistrerRetroObservations();
        }, CAT);
        await recharger(page);

        const ecran = await dessine(page, 'ecran');
        expect(ecran).toContain(images.A);
        expect(ecran).toContain(images.B);
        const pdf = await dessine(page, 'pdf');
        expect(pdf).toContain(images.A);
        expect(pdf).toContain(images.B);
        expect((await lectures(page)).synthese).toEqual([{ categorie: 'Gestes du banc', tampons: [
            { nom: 'Geste un', phrase: 'La phrase du geste un.' }, { nom: 'Geste deux', phrase: 'La phrase du geste deux.' }] }]);
        const base = await enBase(page);
        expect(base.masques.filter((id) => id === 'T_UN' || id === 'T_DEUX').sort()).toEqual(['T_DEUX', 'T_UN']);
        expect(await page.evaluate(() => window.db.getSync('categoriesPerso', null) || []), 'la catégorie, elle, est partie').toEqual([]);
    });

    test('« Réinitialiser », puis recharger : les tampons à soi restent peints et lus ; la palette est celle du jeu fourni', async ({ page }) => {
        const images = await installer(page);
        await page.evaluate(() => { window.confirm = () => true; window.travauxOutils.reinitialiserRetroObservations(); });
        await recharger(page);

        expect(await dessine(page, 'ecran')).toContain(images.A);
        expect(await dessine(page, 'pdf')).toContain(images.A);
        expect((await lectures(page)).synthese).toEqual([{ categorie: 'Gestes du banc', tampons: [{ nom: 'Geste un', phrase: 'La phrase du geste un.' }] }]);
        const offerts = await palette(page);
        expect(offerts).not.toContain('T_UN');
        expect(offerts).not.toContain('T_DEUX');
        expect(offerts, 'le jeu fourni est revenu').toContain('obs-hoc');
    });

    // ↻ Lot 2 de la 1.280 : plus besoin de l'avoir « gardé » d'abord, la bibliothèque lit le catalogue.
    test('la bibliothèque : un tampon supprimé revient par « Utiliser dans ma palette », sans doublon', async ({ page }) => {
        await installer(page);
        await page.evaluate(async () => {
            window.travauxOutils.ouvrirEditionRetroObservations();
            window.travauxOutils.supprimerTamponRetroObs('T_UN');
            window.travauxOutils.enregistrerRetroObservations();
        });
        expect((await enBase(page)).masques).toContain('T_UN');
        expect(await palette(page)).not.toContain('T_UN');

        await page.evaluate(async () => { await window.tamponsBibliotheque.ajouterDepuisBibliotheque('T_UN'); });
        const base = await enBase(page);
        expect(base.masques).not.toContain('T_UN');
        expect(base.definitions.filter((c) => c.id === 'T_UN'), 'une seule définition').toHaveLength(1);
        expect(await palette(page)).toContain('T_UN');
    });
});

test.describe('Lot T (1.279) — T2 : à l\'export du PDF, la copie fige ses tampons', () => {
    test.beforeEach(({ page }) => { page.setDefaultTimeout(20000); });

    const FIGEE = [{ categorie: 'Gestes du banc', tampons: [{ nom: 'Geste un', phrase: 'La phrase du geste un.' }] }];
    const DU_MOMENT = [{ categorie: 'Catégorie renommée', tampons: [{ nom: 'Nom changé', phrase: 'Phrase changée.' }] }];

    test('copie exportée : renommer, changer le dessin et la phrase → rien ne bouge (écran, PDF régénéré, synthèse, rétroaction)', async ({ page }) => {
        const images = await installer(page);
        await page.evaluate(() => window.travauxStockage.marquerExporte('FT651'));
        const base = await enBase(page);
        expect(base.fige, 'la marque d\'export a écrit le figé').toBeTruthy();
        expect(base.fige.tampons.T_UN).toMatchObject({ nom: 'Geste un', phrase: 'La phrase du geste un.', nomCategorie: 'Gestes du banc', image: images.A });

        await changerLesReglages(page, images);
        await recharger(page);

        const ecran = await dessine(page, 'ecran');
        expect(ecran, 'à l\'écran : le dessin figé').toContain(images.A);
        expect(ecran, 'à l\'écran : pas le dessin du moment').not.toContain(images.C);
        const pdf = await dessine(page, 'pdf');
        expect(pdf, 'au PDF régénéré : le dessin figé').toContain(images.A);
        expect(pdf, 'au PDF régénéré : pas le dessin du moment').not.toContain(images.C);
        const lu = await lectures(page);
        expect(lu.synthese, 'la synthèse').toEqual(FIGEE);
        expect(lu.specifique, 'la rétroaction spécifique').toContain('Geste un');
        expect(lu.specifique).toContain('La phrase du geste un.');
        expect(lu.specifique).not.toContain('Nom changé');
        expect(await palette(page), 'témoin : la palette, elle, suit les réglages').toContain('T_UN');
    });

    test('copie verrouillée, non exportée : tout suit les réglages du moment', async ({ page }) => {
        const images = await installer(page);
        await page.evaluate(async () => {
            const evals = window.db.getSync(window.cle('evaluationsSauvegardees'), []);
            evals[0].verrouillee = true;
            window.db.setSync(window.cle('evaluationsSauvegardees'), evals);
            await window.db.flush();
        });
        await changerLesReglages(page, images);
        await recharger(page);

        expect((await enBase(page)).fige, 'pas de figé sans export').toBeNull();
        const ecran = await dessine(page, 'ecran');
        expect(ecran).toContain(images.C);
        expect(ecran).not.toContain(images.A);
        expect(await dessine(page, 'pdf')).toContain(images.C);
        expect((await lectures(page)).synthese).toEqual(DU_MOMENT);
    });

    test('ré-export (S4) : le tampon déjà figé garde son figé ; le tampon neuf est figé aux valeurs du moment ; le figé voyage par le codex', async ({ page, browser }) => {
        const images = await installer(page);
        await page.evaluate(() => window.travauxStockage.marquerExporte('FT651'));
        await changerLesReglages(page, images);

        // La copie est retouchée : T_DEUX y est posé ; puis elle est réexportée.
        await page.evaluate(async () => {
            const annotation = window.travauxAnnotation.getAnnotationCourante();   // celle de la copie ouverte, que l'éditeur réenregistre
            annotation.pages[0].stickers.push({ id: 'STK_9', autocollantId: 'T_DEUX', x: 0.6, y: 0.2, width: 0.1, height: 0.07 });
            window.travauxStockage.sauvegarderAnnotationFichier(annotation, { discret: true });
            window.travauxStockage.marquerExporte('FT651');
            // Après le ré-export, T_DEUX change à son tour.
            const pers = window.db.getSync('personnalisationObservations', null);
            pers.T_DEUX = { nom: 'Deux changé', imageBase64: pers.T_UN.imageBase64 };
            window.db.setSync('personnalisationObservations', pers);
            window.travauxOutils.rechargerTamponsPersonnalises();
            await window.db.flush();
        });
        await recharger(page);

        const fige = (await enBase(page)).fige;
        expect(fige.tampons.T_UN, 'le premier figé est gardé').toMatchObject({ nom: 'Geste un', image: images.A, phrase: 'La phrase du geste un.' });
        expect(fige.tampons.T_DEUX, 'le tampon neuf : les valeurs du ré-export').toMatchObject({ nom: 'Geste deux', image: images.B, nomCategorie: 'Catégorie renommée' });
        const ecran = await dessine(page, 'ecran');
        expect(ecran).toContain(images.A);
        expect(ecran).toContain(images.B);
        expect(ecran).not.toContain(images.C);
        expect((await lectures(page)).synthese[0].tampons.map((t) => t.nom)).toEqual(['Geste un', 'Geste deux']);

        // LE FIGÉ VOYAGE : la sélection sort par le vrai `Codex.actionExporterSelection`, s'ouvre dans un espace neuf par
        // le vrai `Codex.charger` ; la copie y arrive avec son figé, identique.
        const sortie = await page.evaluate(async () => {
            window.__fichiers = new Map();
            window.db.storeBlob = async (enr) => { window.__fichiers.set(enr.id, enr); };
            window.db.getBlob = async (id) => window.__fichiers.get(id) || null;
            const cv = document.createElement('canvas'); cv.width = 40; cv.height = 60;
            const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
            await window.travauxStockage.stockerBlob('FT651', blob, 'TEST1209', 'p651-1', { notifier: false });
            // « Exporter une sélection » demande deux trimestres au moins, nommés comme de vrais trimestres : la copie
            // exportée (sa ligne telle que `marquerExporte` l'a écrite, figé compris) est rangée sous h2032.
            const ligne = window.travauxStockage.obtenirFichierParId('FT651');
            window.db.setSync('h2032_groupeEtudiants', [{ da: 'TEST1209', nom: 'Courageux', prenom: 'Condor', groupe: '01' }]);
            window.db.setSync('h2032_fichiersTravaux', [ligne]);
            window.db.setSync('a2032_groupeEtudiants', [{ da: '9000992', nom: 'Fictif', prenom: 'Camille', groupe: '02' }]);
            await window.db.flush();
            window.uiDialogues.demanderSaisie = async () => 'tous';
            window.uiDialogues.confirmerAction = async () => true;
            let recu = null;
            window.showSaveFilePicker = async () => ({ kind: 'file', name: 'selection.zip',
                createWritable: async () => ({ write: async (b) => { recu = b; }, abort: async () => {}, close: async () => {} }) });
            await window.Codex.actionExporterSelection();
            if (!recu) return null;
            const o = new Uint8Array(await recu.arrayBuffer());
            let binaire = '';
            for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
            return btoa(binaire);
        });
        expect(sortie, 'la sélection a été écrite').not.toBeNull();

        const contexte = await browser.newContext();
        const neuve = await contexte.newPage();
        neuve.setDefaultTimeout(20000);
        await neuve.goto(page.url().split('#')[0]);
        await neuve.waitForFunction(() => typeof window.Codex !== 'undefined' && window.travauxStockage && typeof window.db !== 'undefined' && typeof window.cle === 'function');
        await attendre(neuve, 1500);
        const revenu = await neuve.evaluate(async (b64) => {
            window.__fichiers = new Map();
            window.db.storeBlob = async (enr) => { window.__fichiers.set(enr.id, enr); };
            window.db.getBlob = async (id) => window.__fichiers.get(id) || null;
            await window.Codex.charger(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], 'selection.zip', { type: 'application/zip' }));
            const copie = (window.db.getSync('h2032_fichiersTravaux', []) || []).find((f) => f.id === 'FT651');
            return copie ? (copie.tamponsFiges || null) : 'copie absente';
        }, sortie);
        await contexte.close();
        expect(revenu, 'le figé est revenu avec la copie, identique').toEqual(fige);
    });
});

// ══════════════════════════════════════════════════════════════════════════════════════
// 20 déc. 2026 — UN TAMPON POSÉ SANS DÉFINITION SE LIT DANS CE QU'IL RESTE DE LUI
// Mesuré dans les données de Grégoire : la définition n'est plus dans `tamponsPersonnalises` ; le nom et le dessin
// restent dans `personnalisationObservations`, la catégorie au registre `tamponsRetires`. Avant ce correctif, le
// tampon n'était plus peint (écran, PDF) et se lisait sous « Autres tampons ». Jumeau Vitest :
// tests/unit/sentinelle-tampons-sans-definition-lus-2026-12-20.test.js.
// ══════════════════════════════════════════════════════════════════════════════════════
test.describe('un tampon posé sans définition', () => {
    test('est peint sur la copie (écran, PDF) et lu sous sa catégorie d\'origine, sans rien écrire dans les tampons', async ({ page }) => {
        const images = await installer(page);
        await page.evaluate(async ({ CAT }) => {
            // Le stock mesuré : plus de définition, plus de catégorie ; il reste le nom, le dessin et le registre.
            window.db.setSync('tamponsPersonnalises', [{ id: 'T_DEUX', nom: 'Geste deux', categorie: 'cat_qui_reste' }]);
            window.db.setSync('categoriesPerso', [{ id: 'cat_qui_reste', nom: 'Ce qui reste' }]);
            window.db.setSync('nomsCategoriesTampons', { cat_qui_reste: 'Ce qui reste' });
            window.db.setSync('tamponsRetires', { T_UN: { nom: 'Geste un', categorie: CAT, categorieNom: 'Gestes du banc', retireLe: '2026-12-01T00:00:00.000Z' } });
            window.db.setSync('_migration_tampons_stock_1280', true);   // la reprise de la 1.280 a déjà tourné
            await window.db.flush();
        }, { CAT });
        await recharger(page);

        const avant = await page.evaluate(() => JSON.stringify([window.db.getSync('tamponsPersonnalises', null), window.db.getSync('personnalisationObservations', null), window.db.getSync('tamponsRetires', null)]));
        // Le dessin se charge à la première lecture : la copie se repeint d'elle-même quand il arrive.
        await page.evaluate(() => window.travauxAnnotation.reRendreAnnotations());
        await attendre(page, 500);
        expect(await dessine(page, 'ecran'), 'peint à l\'écran').toContain(images.A);
        expect(await dessine(page, 'pdf'), 'peint dans le PDF').toContain(images.A);
        const lu = await lectures(page);
        expect(lu.synthese).toEqual([{ categorie: 'Gestes du banc', tampons: [{ nom: 'Geste un', phrase: 'La phrase du geste un.' }] }]);
        expect(await palette(page), 'il ne revient pas dans la palette').not.toContain('T_UN');
        const apres = await page.evaluate(() => JSON.stringify([window.db.getSync('tamponsPersonnalises', null), window.db.getSync('personnalisationObservations', null), window.db.getSync('tamponsRetires', null)]));
        expect(apres, 'rien n\'est écrit dans les tampons').toBe(avant);
    });
});
