// Tableau blanc, lot A (27 déc. 2026) — les documents du tableau blanc (l'ancienne « Modélisation », Labo › Animation)
// rangés par trimestre et par groupe, la reprise de l'ancienne liste commune, et « Reprendre… ».
//
// LE DÉFAUT, mesuré sous Chromium le 27 déc. 2026 (mesure-lot-a.mjs) : la liste `fichiersModelisation` était commune à
// tous les trimestres, ses annotations rangées par trimestre. Document annoté à l'automne, hiver actif : le document
// s'affichait, sans ses traits. Inscrire le nom au registre sans plus : la liste restait sous l'ancienne clé que plus
// rien ne lisait (aucun document affiché), ou les boucles du démarrage la versaient entière à l'hiver.
//
// CE QUE CE BANC JUGE, sur la vraie page et la vraie base :
//   1. les quatre cas mesurés : l'annotation d'automne se retrouve à l'automne, l'hiver ne montre pas le document ;
//   2. un document annoté dans deux trimestres : présent dans les deux ; supprimé dans l'un, il s'ouvre dans l'autre ;
//   3. un codex d'avant, ouvert par le vrai `Codex.charger` : ses documents sont répartis, rien n'attend un rechargement ;
//   4. deux groupes : chacun ses documents, les communs partout, le mode cours, un groupe supprimé ;
//   5. le groupe changé pendant qu'un document est ouvert : le document se ferme, aucune liste n'est récrite ;
//   6. le trimestre clos : ni « + Ouvrir », ni « Reprendre… » ;
//   7. « Reprendre… » : une copie sans annotations, l'original intact, chacun survit à la suppression de l'autre,
//      et un fichier absent est dit sans rien créer.
//
// CE QU'IL NE JUGE PAS : les fichiers vivent dans un magasin en mémoire (WebKit sous Linux ne range pas de Blob en base
// depuis file://) ; la réunion de deux codex par l'écran (son versement est jugé par tests/unit/tableau-blanc-rangement
// et par tests/unit/tableau-blanc-codex.test.js) ; la démo ouverte puis quittée (jugée par le plan, en Vitest).

import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

const PNG_1PX = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const TRAIT = { 0: { strokes: [{ points: [[0, 0], [1, 1]] }] } };

const TRIMESTRES = [
    { id: 'a2026', nom: 'Automne 2026', session: 'A', annee: '2026', actif: false },
    { id: 'h2027', nom: 'Hiver 2027', session: 'H', annee: '2027', actif: true }
];
const COURS = [{ id: 'C_BANC_1', codeCours: '601-101', nomCours: 'Cours du banc' }, { id: 'C_BANC_2', codeCours: '601-102', nomCours: 'Autre cours du banc' }];
const GROUPES = [
    { id: 'GC_A', coursId: 'C_BANC_1', groupeNum: '00001', trimestreId: 'h2027', actif: true },
    { id: 'GC_B', coursId: 'C_BANC_1', groupeNum: '00002', trimestreId: 'h2027', actif: false },
    { id: 'GC_C', coursId: 'C_BANC_2', groupeNum: '00003', trimestreId: 'h2027', actif: false }
];
const doc = (id, plus = {}) => Object.assign({
    id, nomFichier: id + '.png', typeMIME: 'image/png', tailleFichier: 70, source: 'modelisation', thumbnailDataUrl: '',
    dateImport: '2026-10-01T12:00:00Z'
}, plus);
const annotation = (fichierId) => ({ id: 'AN_' + fichierId, fichierId, pages: TRAIT });

async function demarrer(page) {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await poserLeMagasin(page);
}

/** Le magasin des fichiers, en mémoire ; `ids` : les fichiers présents. Reposé après chaque rechargement. */
async function poserLeMagasin(page, ids = []) {
    await page.evaluate(({ png, ids }) => {
        const octets = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
        window.__fichiers = new Map();
        ids.forEach((id) => window.__fichiers.set(id, { id, blob: new Blob([octets], { type: 'image/png' }) }));
        db.storeBlob = async (enr) => { window.__fichiers.set(enr.id, enr); };
        db.getBlob = async (id) => window.__fichiers.get(id) || null;
        db.deleteBlob = async (id) => { window.__fichiers.delete(id); };
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
        if (window.Codex) window.Codex.proposerAvantSuppression = async () => true;
    }, { png: PNG_1PX, ids });
}

/** Sème un espace (clé → valeur), puis recharge : c'est le démarrage qui range. */
async function semerEtRecharger(page, donnees, fichiers = []) {
    await page.evaluate(async (donnees) => {
        Object.keys(donnees).forEach((k) => { if (donnees[k] === null) db.removeSync(k); else db.setSync(k, donnees[k]); });
        await db.flush();
    }, donnees);
    await page.reload();
    await attendreApplication(page);
    await poserLeMagasin(page, fichiers);
}

const etat = (page) => page.evaluate(() => {
    const n = (k) => { const v = db.getSync(k, null); return Array.isArray(v) ? v.map((f) => f.id) : v; };
    return {
        cle: cle('fichiersModelisation'), nue: n('fichiersModelisation'),
        a2026: n('a2026_fichiersModelisation'), h2027: n('h2027_fichiersModelisation')
    };
});

async function ouvrirLOutil(page) {
    await page.evaluate(() => { afficherSection('labo'); afficherSousSection('labo-animation'); });
    await page.locator('#labo-animation .rangee-selection-section[data-param="modelisation"]').click();
    await expect(page.locator('#model-toolbar')).toBeVisible();
}

const etiquettes = (page) => page.locator('#model-carrousel-badges .annot-badge').evaluateAll((els) => els.map((e) => e.getAttribute('data-id')));

async function activerGroupe(page, valeur) {
    await page.evaluate(async (valeur) => { await window.changerGroupeCoursActifV2(valeur); await db.flush(); }, valeur);
}

test.beforeEach(async ({ page }) => {
    page.setDefaultTimeout(20000);
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await demarrer(page);
});

test.describe('tableau blanc · la reprise de l\'ancienne liste commune, au démarrage', () => {
    const ANCIEN = {
        trimestres: TRIMESTRES, trimestreActif: 'h2027',
        fichiersModelisation: [doc('FM_AUT'), doc('FM_NU', { dateImport: '2026-11-01T12:00:00Z' })],
        a2026_annotationsTravaux: [annotation('FM_AUT')]
    };
    const cas = [
        ['appareil déjà en service (drapeau du rapatriement posé)', { migration_residus_cles_nues_done: true }],
        ['drapeau du rapatriement absent', { migration_residus_cles_nues_done: null }],
        ['`calendrierComplet` resté sans préfixe', { migration_residus_cles_nues_done: true, calendrierComplet: { x: 1 } }]
    ];
    for (const [nom, plus] of cas) {
        test('cas mesuré · ' + nom + ' : le document annoté à l\'automne y retrouve ses traits', async ({ page }) => {
            await semerEtRecharger(page, Object.assign({}, ANCIEN, plus));
            const e = await etat(page);
            expect(e.cle).toBe('h2027_fichiersModelisation');
            expect(e.nue, 'l\'ancienne clé est retirée une fois les copies relues').toBeNull();
            expect(e.a2026, 'le document annoté à l\'automne est rangé à l\'automne').toEqual(['FM_AUT']);
            expect(e.h2027, 'l\'hiver ne montre pas le document de l\'automne ; le document sans trait ni date reconnue va à l\'actif').toEqual(['FM_NU']);

            // Hiver actif : l'outil ne montre que le document de l'hiver.
            await ouvrirLOutil(page);
            expect(await etiquettes(page)).toEqual(['FM_NU']);

            // Retour à l'automne : le document est là, dit « Annoté ».
            await page.evaluate(async () => { window.changerTrimestreActif('a2026'); await db.flush(); });
            await page.reload();
            await attendreApplication(page);
            await poserLeMagasin(page);
            await ouvrirLOutil(page);
            expect(await etiquettes(page)).toEqual(['FM_AUT']);
            await expect(page.locator('#model-carrousel-badges .annot-badge[data-id="FM_AUT"] .travaux-badge-pill')).toHaveText('Annoté');
            expect(await page.evaluate(() => !!travauxStockage.obtenirAnnotationFichier('FM_AUT'))).toBe(true);
        });
    }

    test('sans annotation, le document suit la date de son import ; rejouée, la reprise ne change rien', async ({ page }) => {
        await semerEtRecharger(page, Object.assign({}, ANCIEN, {
            a2026_cadreCalendrier: { dateDebut: '2026-08-24', finCours: '2026-12-11', finTrimestre: '2026-12-22' },
            h2027_cadreCalendrier: { dateDebut: '2027-01-18', finCours: '2027-05-14', finTrimestre: '2027-05-25' }
        }));
        const premier = await etat(page);
        expect(premier.a2026).toEqual(['FM_AUT', 'FM_NU']);
        expect(premier.h2027).toBeNull();
        await page.reload();
        await attendreApplication(page);
        expect(await etat(page)).toEqual(premier);
        expect(await page.evaluate(async () => (await TableauBlancRangement.ranger()).raison)).toBe('absente');
    });

    test('sans trimestre, l\'ancienne clé reste la bonne : rien n\'est déplacé', async ({ page }) => {
        await semerEtRecharger(page, { fichiersModelisation: [doc('FM_SEUL')] });
        const e = await etat(page);
        expect(e.cle).toBe('fichiersModelisation');
        expect(e.nue).toEqual(['FM_SEUL']);
    });

    test('un document annoté dans deux trimestres est dans les deux ; supprimé dans l\'un, il s\'ouvre dans l\'autre', async ({ page }) => {
        await semerEtRecharger(page, Object.assign({}, ANCIEN, {
            fichiersModelisation: [doc('FM_DEUX')],
            a2026_annotationsTravaux: [annotation('FM_DEUX')],
            h2027_annotationsTravaux: [annotation('FM_DEUX')]
        }), ['FM_DEUX']);
        const e = await etat(page);
        expect(e.a2026).toEqual(['FM_DEUX']);
        expect(e.h2027).toEqual(['FM_DEUX']);

        await ouvrirLOutil(page);
        await page.evaluate(() => window.modelisation.supprimerFichier('FM_DEUX'));
        await expect(page.locator('#model-carrousel-badges .annot-badge')).toHaveCount(0);
        const apres = await page.evaluate(() => ({
            hiver: db.getSync('h2027_fichiersModelisation', []).map((f) => f.id),
            annotationsHiver: db.getSync('h2027_annotationsTravaux', []).length,
            automne: db.getSync('a2026_fichiersModelisation', []).map((f) => f.id),
            annotationsAutomne: db.getSync('a2026_annotationsTravaux', []).length,
            fichier: window.__fichiers.has('FM_DEUX')
        }));
        expect(apres, 'l\'hiver perd sa fiche et ses traits ; l\'automne garde les siens, et le fichier reste').toEqual({
            hiver: [], annotationsHiver: 0, automne: ['FM_DEUX'], annotationsAutomne: 1, fichier: true
        });

        // Supprimé à son tour à l'automne : plus aucune liste ne le désigne, le fichier part.
        await page.evaluate(async () => { window.changerTrimestreActif('a2026'); await db.flush(); });
        await page.reload();
        await attendreApplication(page);
        await poserLeMagasin(page, ['FM_DEUX']);
        await ouvrirLOutil(page);
        await page.locator('#model-carrousel-badges .annot-badge[data-id="FM_DEUX"]').click();
        await page.waitForFunction(() => window.travauxAnnotation.estActif());
        await page.evaluate(() => window.modelisation.supprimerFichier('FM_DEUX'));
        await expect(page.locator('#model-carrousel-badges .annot-badge')).toHaveCount(0);
        expect(await page.evaluate(() => window.__fichiers.has('FM_DEUX'))).toBe(false);
    });

    test('un codex d\'avant, ouvert : ses documents sont répartis dès l\'ouverture', async ({ page, browser }) => {
        // L'espace d'avant ce lot, écrit par le vrai `Codex.generer` : la liste est sous l'ancienne clé.
        // ⚠ Les fichiers DOIVENT être au magasin : sans eux le codex est incomplet, son ouverture ne purge pas, et le
        // banc ne voyait pas le défaut du 27 déc. 2026 (l'ouverture rejoue le démarrage, qui rangeait la liste avant la
        // purge ; la purge retirait la liste rangée, que le fichier ne porte pas : documents perdus).
        await poserLeMagasin(page, ['FM_AUT', 'FM_NU']);
        const b64 = await page.evaluate(async ({ donnees }) => {
            Object.keys(donnees).forEach((k) => db.setSync(k, donnees[k]));
            await db.flush();
            window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
            const codex = await Codex.generer({ nom: 'Codex d\'avant le tableau blanc', confirmerCopiesManquantes: async () => true });
            const zip = await JSZip.loadAsync(await codex.blob.arrayBuffer());
            const cles = Object.keys(JSON.parse(await zip.file('donnees.json').async('string')));
            if (cles.indexOf('fichiersModelisation') === -1) throw new Error('le codex du banc ne porte pas l\'ancienne clé');
            const portes = Object.keys(zip.files).filter((n) => n.indexOf('travaux/FM_') === 0);
            if (portes.length !== 2) throw new Error('le codex du banc ne porte pas ses deux fichiers : ' + portes.join(', '));
            const o = new Uint8Array(await codex.blob.arrayBuffer());
            let binaire = '';
            for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
            return btoa(binaire);
        }, { donnees: Object.assign({}, ANCIEN, { h2027_annotationsTravaux: [] }) });

        const contexte = await browser.newContext();
        const ailleurs = await contexte.newPage();
        ailleurs.setDefaultTimeout(20000);
        await demarrer(ailleurs);
        const rendu = await ailleurs.evaluate(async (b64) => {
            const octets = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
            await Codex.charger(new File([octets], 'codex-d-avant.zip', { type: 'application/zip' }));
            const n = (k) => { const v = db.getSync(k, null); return Array.isArray(v) ? v.map((f) => f.id) : v; };
            return { nue: n('fichiersModelisation'), a2026: n('a2026_fichiersModelisation'), h2027: n('h2027_fichiersModelisation') };
        }, b64);
        expect(rendu).toEqual({ nue: null, a2026: ['FM_AUT'], h2027: ['FM_NU'] });
        await contexte.close();
    });
});

test.describe('tableau blanc · par groupe', () => {
    const ESPACE = {
        trimestres: TRIMESTRES, trimestreActif: 'h2027', cours: COURS, h2027_groupesCours: GROUPES,
        h2027_fichiersModelisation: [
            doc('FM_A', { groupeCoursId: 'GC_A' }), doc('FM_B', { groupeCoursId: 'GC_B' }), doc('FM_C', { groupeCoursId: 'GC_C' }),
            doc('FM_COMMUN'), doc('FM_ORPHELIN', { groupeCoursId: 'GC_SUPPRIME' })
        ]
    };
    const TOUS = ['FM_A', 'FM_B', 'FM_C', 'FM_COMMUN', 'FM_ORPHELIN'];

    test('chaque groupe voit ses documents et les communs ; le mode cours, ceux de ses groupes', async ({ page }) => {
        await semerEtRecharger(page, ESPACE, TOUS);
        await activerGroupe(page, 'GC_A');
        await ouvrirLOutil(page);
        expect(await etiquettes(page)).toEqual(['FM_A', 'FM_COMMUN', 'FM_ORPHELIN']);

        // Le groupe change pendant que l'outil est à l'écran : la liste suit.
        await activerGroupe(page, 'GC_B');
        expect(await etiquettes(page)).toEqual(['FM_B', 'FM_COMMUN', 'FM_ORPHELIN']);
        await activerGroupe(page, 'cours:C_BANC_1');
        expect(await etiquettes(page)).toEqual(['FM_A', 'FM_B', 'FM_COMMUN', 'FM_ORPHELIN']);
        await activerGroupe(page, 'GC_C');
        expect(await etiquettes(page)).toEqual(['FM_C', 'FM_COMMUN', 'FM_ORPHELIN']);
        expect((await etat(page)).h2027, 'aucun changement de groupe ne récrit la liste').toEqual(TOUS);
    });

    test('un document qu\'on ouvre est rangé avec le groupe actif ; en mode cours, il est commun', async ({ page }) => {
        await semerEtRecharger(page, Object.assign({}, ESPACE, { h2027_fichiersModelisation: [doc('FM_B', { groupeCoursId: 'GC_B' })] }), ['FM_B']);
        await activerGroupe(page, 'GC_A');
        await ouvrirLOutil(page);
        const deposer = async (nom) => {
            const [choix] = await Promise.all([
                page.waitForEvent('filechooser'),
                page.locator('#model-toolbar [data-action="modelisation.ouvrirFichierLocal"]').click()
            ]);
            await choix.setFiles({ name: nom, mimeType: 'image/png', buffer: Buffer.from(PNG_1PX, 'base64') });
            await expect(page.locator('#model-carrousel-badges .annot-badge.actif .annot-badge-nom')).toHaveText(nom);
        };
        await deposer('du-groupe-a.png');
        await activerGroupe(page, 'cours:C_BANC_1');
        await deposer('commun.png');
        const liste = await page.evaluate(() => db.getSync('h2027_fichiersModelisation', []).map((f) => [f.nomFichier, f.groupeCoursId || null]));
        expect(liste, 'la liste ENTIÈRE du trimestre est écrite : le document de l\'autre groupe y reste').toEqual([
            ['FM_B.png', 'GC_B'], ['du-groupe-a.png', 'GC_A'], ['commun.png', null]
        ]);
    });

    test('le groupe changé pendant qu\'un document est ouvert : le document se ferme, rien n\'est écrit ailleurs', async ({ page }) => {
        await semerEtRecharger(page, ESPACE, TOUS);
        await activerGroupe(page, 'GC_A');
        await ouvrirLOutil(page);
        await page.locator('#model-carrousel-badges .annot-badge[data-id="FM_A"]').click();
        await page.waitForFunction(() => window.travauxAnnotation.estActif());
        const avant = await page.evaluate(() => JSON.stringify(db.getSync('h2027_fichiersModelisation', null)));

        await activerGroupe(page, 'GC_B');
        await expect(page.locator('#model-placeholder-vide')).toBeVisible();
        await expect(page.locator('#model-carrousel-badges .annot-badge.actif')).toHaveCount(0);
        expect(await etiquettes(page)).toEqual(['FM_B', 'FM_COMMUN', 'FM_ORPHELIN']);
        expect(await page.evaluate(() => window.travauxAnnotation.estActif())).toBe(false);
        const apres = await page.evaluate(() => ({
            liste: JSON.stringify(db.getSync('h2027_fichiersModelisation', null)),
            // Ouvrir un document pose sa fiche d'annotation, vide (comportement d'avant ce lot) : elle est au document
            // ouvert, dans son trimestre, et nulle part ailleurs.
            annotations: db.getSync('h2027_annotationsTravaux', []).map((a) => [a.fichierId, travauxUI.annotationContientDuContenu(a)]),
            ailleurs: db.keysSync().filter((k) => /annotationsTravaux$/.test(k) && k !== 'h2027_annotationsTravaux')
        }));
        expect(apres, 'la liste n\'a pas changé ; aucun trait, aucune annotation hors du trimestre').toEqual({ liste: avant, annotations: [['FM_A', false]], ailleurs: [] });

        // Un document commun, lui, reste ouvert quand le groupe change.
        await page.locator('#model-carrousel-badges .annot-badge[data-id="FM_COMMUN"]').click();
        await page.waitForFunction(() => window.travauxAnnotation.estActif());
        await activerGroupe(page, 'GC_C');
        await expect(page.locator('#model-carrousel-badges .annot-badge.actif')).toHaveAttribute('data-id', 'FM_COMMUN');
    });

    test('le nom d\'un fichier ne s\'exécute pas dans son étiquette', async ({ page }) => {
        const piege = '<img src=x onerror="window.__piege=1">.png';
        await semerEtRecharger(page, Object.assign({}, ESPACE, { h2027_fichiersModelisation: [doc('FM_PIEGE', { nomFichier: piege })] }));
        await ouvrirLOutil(page);
        await expect(page.locator('#model-carrousel-badges .annot-badge')).toHaveAttribute('title', piege);
        expect(await page.locator('#model-carrousel-badges .annot-badge img:not(.btn-delete-icon)').count()).toBe(0);
        expect(await page.evaluate(() => window.__piege)).toBeUndefined();
    });
});

test.describe('tableau blanc · « Reprendre… »', () => {
    const ESPACE = {
        trimestres: [Object.assign({}, TRIMESTRES[0], { archive: true }), TRIMESTRES[1]], trimestreActif: 'h2027', cours: COURS,
        h2027_groupesCours: GROUPES,
        a2026_groupesCours: [{ id: 'GC_AUT', coursId: 'C_BANC_1', groupeNum: '00009', trimestreId: 'a2026', actif: true }],
        a2026_fichiersModelisation: [doc('FM_AUT', { groupeCoursId: 'GC_AUT' })],
        a2026_annotationsTravaux: [annotation('FM_AUT')],
        h2027_fichiersModelisation: [doc('FM_A', { groupeCoursId: 'GC_A' }), doc('FM_B', { groupeCoursId: 'GC_B' })],
        h2027_annotationsTravaux: [annotation('FM_B')]
    };
    const bouton = (page) => page.locator('#model-btn-reprendre');
    const fenetre = (page) => page.getByRole('dialog').filter({ hasText: 'Reprendre un document' });

    test('le bouton est à côté de « + Ouvrir » ; inactif quand il n\'y a rien à reprendre, et sa bulle le dit', async ({ page }) => {
        await semerEtRecharger(page, { trimestres: TRIMESTRES, trimestreActif: 'h2027', cours: COURS, h2027_groupesCours: GROUPES, h2027_fichiersModelisation: [doc('FM_COMMUN')] }, ['FM_COMMUN']);
        await activerGroupe(page, 'GC_A');
        await ouvrirLOutil(page);
        await expect(page.locator('#model-toolbar .annot-toolbar-fichiers > button')).toHaveText(['+ Ouvrir', 'Reprendre…']);
        await expect(bouton(page)).toBeDisabled();
        await expect(bouton(page)).toHaveAttribute('title', 'Aucun document à reprendre\u00a0: les autres groupes et trimestres n’en ont pas.');
    });

    test('la fenêtre range les documents par trimestre puis par groupe ; choisir pose une copie sans annotations', async ({ page }) => {
        await semerEtRecharger(page, ESPACE, ['FM_AUT', 'FM_A', 'FM_B']);
        await activerGroupe(page, 'GC_A');
        await ouvrirLOutil(page);
        await expect(bouton(page)).toBeEnabled();
        await expect(bouton(page)).toHaveAttribute('title', 'Reprendre un document d’un autre groupe ou trimestre, sans ses annotations');
        await bouton(page).click();
        await expect(fenetre(page)).toBeVisible();
        expect(await fenetre(page).locator('.model-reprise-trimestre, .model-reprise-groupe, .model-reprise-ligne').allTextContents()).toEqual([
            'Hiver 2027', '601-101 · gr. 00002', 'FM_B.png',
            'Automne 2026', '601-101 · gr. 00009', 'FM_AUT.png'
        ]);
        // Les cibles tactiles : 44 px au moins.
        const hauteurs = await fenetre(page).locator('.model-reprise-ligne').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
        hauteurs.forEach((h) => expect(h).toBeGreaterThanOrEqual(44));

        // Échap ne reprend rien.
        await page.keyboard.press('Escape');
        await expect(fenetre(page)).toHaveCount(0);
        expect((await etat(page)).h2027).toEqual(['FM_A', 'FM_B']);

        // Un trimestre clos peut être la source.
        await bouton(page).click();
        await fenetre(page).locator('.model-reprise-ligne[data-id="FM_AUT"]').click();
        await expect(fenetre(page)).toHaveCount(0);
        await page.waitForFunction(() => window.travauxAnnotation.estActif());
        const apres = await page.evaluate(() => {
            const hiver = db.getSync('h2027_fichiersModelisation', []);
            const copie = hiver[hiver.length - 1];
            return {
                ids: hiver.map((f) => f.id), copie,
                fichierDeLaCopie: window.__fichiers.has(copie.id),
                annotationsDeLaCopie: db.getSync('h2027_annotationsTravaux', []).filter((a) => a.fichierId === copie.id).length,
                automne: JSON.stringify(db.getSync('a2026_fichiersModelisation', null)),
                annotationsAutomne: JSON.stringify(db.getSync('a2026_annotationsTravaux', null))
            };
        });
        expect(apres.ids).toHaveLength(3);
        expect(apres.copie.id).toMatch(/^FM_/);
        expect(apres.copie.id).not.toBe('FM_AUT');
        expect(apres.copie).toMatchObject({ nomFichier: 'FM_AUT.png', groupeCoursId: 'GC_A', repriseDe: 'FM_AUT', source: 'modelisation' });
        expect(apres.fichierDeLaCopie, 'la copie a son propre fichier').toBe(true);
        expect(apres.annotationsDeLaCopie, 'la copie arrive sans annotations').toBe(0);
        expect(apres.automne, 'l\'original ne change pas').toBe(JSON.stringify(ESPACE.a2026_fichiersModelisation));
        expect(apres.annotationsAutomne, 'ses annotations non plus').toBe(JSON.stringify(ESPACE.a2026_annotationsTravaux));
        await expect(page.locator('#model-carrousel-badges .annot-badge.actif')).toHaveAttribute('data-id', apres.copie.id);

        // Supprimer la copie laisse l'original s'ouvrir.
        await page.evaluate((id) => window.modelisation.supprimerFichier(id), apres.copie.id);
        await expect(page.locator('#model-carrousel-badges .annot-badge[data-id="' + apres.copie.id + '"]')).toHaveCount(0);
        expect(await page.evaluate((id) => [window.__fichiers.has(id), window.__fichiers.has('FM_AUT')], apres.copie.id)).toEqual([false, true]);
    });

    test('un fichier absent est dit, et rien n\'est créé', async ({ page }) => {
        await semerEtRecharger(page, ESPACE, ['FM_A']);   // le fichier de FM_B n'est pas sur l'appareil
        await activerGroupe(page, 'GC_A');
        await ouvrirLOutil(page);
        await page.evaluate(() => { window.__erreurs = []; const d = notifications.erreur; notifications.erreur = (t, m) => { window.__erreurs.push([t, m]); return d.call(notifications, t, m); }; });
        await bouton(page).click();
        await fenetre(page).locator('.model-reprise-ligne[data-id="FM_B"]').click();
        await expect.poll(() => page.evaluate(() => window.__erreurs.length)).toBe(1);
        expect(await page.evaluate(() => window.__erreurs[0])).toEqual(['Document introuvable', 'Le fichier de ce document n’est plus sur cet appareil\u00a0: rien n’a été repris.']);
        expect((await etat(page)).h2027).toEqual(['FM_A', 'FM_B']);
        expect(await page.evaluate(() => Array.from(window.__fichiers.keys()))).toEqual(['FM_A']);
    });

    test('un trimestre clos n\'est jamais la destination : ni « + Ouvrir », ni « Reprendre… »', async ({ page }) => {
        await semerEtRecharger(page, Object.assign({}, ESPACE, {
            trimestres: [Object.assign({}, TRIMESTRES[0], { archive: true, actif: true }), Object.assign({}, TRIMESTRES[1], { actif: false })],
            trimestreActif: 'a2026'
        }), ['FM_AUT', 'FM_A', 'FM_B']);
        await ouvrirLOutil(page);
        const avant = await etat(page);
        const choisi = await page.evaluate(async () => {
            let ouvert = false;
            const creer = document.createElement.bind(document);
            document.createElement = (b) => { const el = creer(b); if (String(b).toLowerCase() === 'input') ouvert = true; return el; };
            window.modelisation.ouvrirFichierLocal();
            await window.modelisation.reprendreDocument();
            document.createElement = creer;
            return { selecteur: ouvert, fenetre: !!document.getElementById('overlay-model-reprise') };
        });
        expect(choisi, 'aucun sélecteur de fichier, aucune fenêtre de reprise').toEqual({ selecteur: false, fenetre: false });
        expect(await etat(page)).toEqual(avant);
    });
});

// ─── Captures pour Grégoire (CAPTURES_TABLEAU_BLANC=<dossier>) ────────────────────────────
const CAPTURES = process.env.CAPTURES_TABLEAU_BLANC || '';
for (const largeur of [1180, 820]) {
    for (const clair of [true, false]) {
        test(`captures · ${largeur} px, ${clair ? 'clair' : 'sombre'}`, async ({ page }) => {
            test.skip(!CAPTURES, 'CAPTURES_TABLEAU_BLANC non défini');
            await page.setViewportSize({ width: largeur, height: largeur === 820 ? 1180 : 820 });
            await semerEtRecharger(page, {
                trimestres: TRIMESTRES, trimestreActif: 'h2027', cours: COURS, h2027_groupesCours: GROUPES,
                a2026_groupesCours: [{ id: 'GC_AUT', coursId: 'C_BANC_1', groupeNum: '00009', trimestreId: 'a2026', actif: true }],
                a2026_fichiersModelisation: [doc('FM_AUT', { groupeCoursId: 'GC_AUT', nomFichier: 'consigne-analyse-litteraire.pdf' }), doc('FM_AUT2', { nomFichier: 'exemple-introduction.png' })],
                h2027_fichiersModelisation: [doc('FM_A', { groupeCoursId: 'GC_A', nomFichier: 'plan-de-la-dissertation.pdf' }), doc('FM_B', { groupeCoursId: 'GC_B', nomFichier: 'photo-du-tableau-semaine-2.png' })]
            }, ['FM_AUT', 'FM_AUT2', 'FM_A', 'FM_B']);
            await page.evaluate((c) => {
                document.body.classList.toggle('mode-clair', c);
                ['FM_AUT', 'FM_AUT2', 'FM_B'].forEach((id, i) => {
                    const canevas = document.createElement('canvas');
                    canevas.width = 80; canevas.height = 80;
                    const x = canevas.getContext('2d');
                    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 80, 80);
                    x.fillStyle = ['#2a6f97', '#6a994e', '#bc6c25'][i];
                    for (let l = 0; l < 5; l++) x.fillRect(10, 12 + l * 13, 40 + ((l * 17 + i * 11) % 20), 5);
                    travauxStockage.stockerThumbnail(id, canevas.toDataURL('image/png'));
                });
            }, clair);
            await activerGroupe(page, 'GC_A');
            await ouvrirLOutil(page);
            const suffixe = `${largeur}-${clair ? 'clair' : 'sombre'}`;
            await page.screenshot({ path: path.join(CAPTURES, `tableau-blanc-barre-${suffixe}.png`) });
            await page.locator('#model-btn-reprendre').click();
            await expect(page.getByRole('dialog').filter({ hasText: 'Reprendre un document' })).toBeVisible();
            await expect(page.locator('.model-reprise-vignette').first()).toHaveAttribute('src', /^data:image/);
            await page.screenshot({ path: path.join(CAPTURES, `tableau-blanc-reprendre-${suffixe}.png`) });
        });
    }
}
