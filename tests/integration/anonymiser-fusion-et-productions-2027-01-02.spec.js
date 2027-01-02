import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { entrerDansLaDemo } from './harness/parcours-de-comparaison.js';
import { fichiersEnBaseSousWebkit } from './harness/fichiers-en-base-webkit.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// « ANONYMISER ET FIGER » (1.325) — DEUX VRAIS CODEX, DE VRAIS FICHIERS DÉPOSÉS
// =======================================================================
//
// Écrit à l'assemblage de la 1.325 : ce que le banc du lot (anonymiser-et-figer-2027-01-02) disait non joué.
//   1. le geste sur un trimestre qui porte un vrai PDF déposé, sa vignette, et les traces rangées hors du trimestre
//      (table de correspondance de l'export pour la recherche, noms scouts, tirage, double des présences) : rien ne reste,
//      dans AUCUNE base du navigateur ;
//   2. « Fusionner », par le menu, le codex d'avant le geste (écrit par le vrai `Codex.generer`) : les noms et le fichier
//      ne reviennent pas, le reste de l'autre codex entre ;
//   3. l'inverse : ici les noms, là-bas le trimestre anonymisé ; rien ne se mêle ;
//   4. un appareil qui n'a pas ce trimestre le reçoit anonymisé, et figé ;
//   5. ouvrir le codex d'avant : la question dit que les noms reviendront ; « Annuler » ne touche à rien ;
//   6. les notes quand recevoir une production vaut remise : identiques après le geste, avec le témoin que les
//      réceptions comptaient.
// CE QU'IL NE JUGE PAS : Safari, l'iPad, de vraies données. Sous WebKit, les octets sont rangés par le relais
// `fichiers-en-base-webkit`. Tous les noms sont inventés.

const CLOS = 'a2031';
const ACTIF = 'h2032';
const NOMS = ['Latulipe', 'Tremblay', 'Éloïse', '2031001', '2031002', 'Rhinocéros', 'Ludique'];
const PDF = '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF % PRODUCTION_TEMOIN';
const dossier = () => fs.mkdtempSync(path.join(os.tmpdir(), 'anonymiser-fusion-'));
const dialogue = (page) => page.locator('#overlay-ui-dialogue');

async function demarrer(page) {
    page.setDefaultTimeout(20000);
    await fichiersEnBaseSousWebkit(page);
    await page.goto(indexHtml);
    await attendreApplication(page);
}
async function recharger(page) {
    await page.evaluate(() => db.flush());
    await page.reload();
    await attendreApplication(page);
}

/** L'espace d'un appareil. `avecClos` : il porte l'automne 2031, clos, avec ses noms et un vrai fichier déposé. */
async function remplir(page, avecClos, interventions) {
    await page.evaluate(async ({ CLOS, ACTIF, PDF, avecClos, interventions }) => {
        const actif = { id: ACTIF, nom: 'Hiver 2032', actif: true };
        await db.set('trimestres', avecClos ? [actif, { id: CLOS, nom: 'Automne 2031', archive: true, dateFin: '2031-12-20' }] : [actif]);
        await db.set('trimestreActif', ACTIF);
        await db.set(ACTIF + '_groupeEtudiants', [{ id: 11, da: '2032011', prenom: 'Florence', nom: 'Gauthier', groupe: '00001' }]);
        await db.set(ACTIF + '_interventions', interventions.map((id) => ({ id, titre: 'Intervention fictive ' + id, date: '2032-01-20' })));
        await db.set('_codex_etat', { actif: true, nom: 'Codex d\'ici', derniereSauvegarde: new Date().toISOString(), modificationsDepuis: null, manifeste: null, temoinFiable: true });
        if (avecClos) {
            await db.set(CLOS + '_groupesCours', [{ id: 'GC_A1', coursId: 'C1', groupeNum: '00001', nom: 'A2031-601-101-MQ-00001' }]);
            await db.set(CLOS + '_groupeEtudiants', [
                { id: 1, da: '2031001', prenom: 'Rose', nom: 'Latulipe', groupe: '00001' },
                { id: 2, da: '2031002', prenom: 'Éloïse', nom: 'Tremblay', groupe: '00001' }]);
            await db.set(CLOS + '_productions', [{ id: 'P1', titre: 'Analyse fictive', type: 'sommative', ponderation: 20 }]);
            await db.set(CLOS + '_evaluationsSauvegardees', [{ id: 'EV1', etudiantDA: '2031001', etudiantNom: 'Rose Latulipe', productionId: 'P1', groupeCoursId: 'GC_A1', noteFinale: 71, criteres: [] }]);
            await db.set(CLOS + '_fichiersTravaux', [{ id: 'FT_F1', etudiantDA: '2031001', productionId: 'P1', nomFichier: 'Latulipe_Rose_2031001.pdf', typeFichier: 'application/pdf', groupeCoursId: 'GC_A1', dateImport: '2031-10-02T14:00:00.000Z' }]);
            await db.storeBlob({ id: 'FT_F1', blob: new Blob([PDF], { type: 'application/pdf' }), metadata: { nomFichier: 'Latulipe_Rose_2031001.pdf' } });
            await db.set('thumbnail_FT_F1', 'data:image/png;base64,VIGNETTE_TEMOIN');
            // Hors du trimestre, ou rangé à côté : chacune de ces clés a son écrivain dans js/.
            await db.set('tableCorrespondance_' + CLOS, { trimestre: CLOS, correspondances: { ab12cd: '2031001', ef34: '2031002' } });
            await db.set(CLOS + '_mapping_anonymisation', { 2031001: { prenom: 'Rhinocéros', nom: 'Ludique', nomComplet: 'Rhinocéros Ludique', numero: 1, ordreAffichage: 0, format: 'scout2' } });
            await db.set('etatTirage', { exclus: ['2031002'], dejaTires: [], avecRemise: false, nombreATirer: 1, coursId: 'C1' });
            localStorage.setItem('presencesSecoursFermeture', JSON.stringify({ marque: '1:1', cle: CLOS + '_presences', paires: [{ avant: null, apres: { date: '2031-09-03', da: '2031002' } }] }));
        }
        await db.flush();
    }, { CLOS, ACTIF, PDF, avecClos, interventions });
    await recharger(page);
}

/** TOUT ce que le navigateur garde : chaque base, chaque magasin, les fichiers lus en texte, et localStorage. */
const toutLeNavigateur = (page) => page.evaluate(async () => {
    const morceaux = [];
    const lire = (r) => new Promise((ok, non) => { r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
    for (const info of await indexedDB.databases()) {
        const base = await lire(indexedDB.open(info.name));
        for (const magasin of Array.from(base.objectStoreNames)) {
            const rangs = await lire(base.transaction(magasin).objectStore(magasin).getAll());
            for (const r of rangs) {
                morceaux.push(info.name + '/' + magasin + '=' + JSON.stringify(r));
                if (r && r.blob instanceof Blob) morceaux.push(await r.blob.text());
                if (r && r.__octets) morceaux.push(new TextDecoder().decode(r.__octets));
            }
        }
        base.close();
    }
    for (const k of Object.keys(localStorage)) morceaux.push(k + '=' + localStorage.getItem(k));
    for (const k of Object.keys(sessionStorage)) morceaux.push(k + '=' + sessionStorage.getItem(k));
    db.memoryCache.forEach((v, k) => morceaux.push(k + '=' + JSON.stringify(v)));
    return morceaux.join('\n');
});

async function ecrireLeCodex(page, chemin) {
    const b64 = await page.evaluate(async () => {
        const vrai = window.SecuriteExportPreview.previewZipEtConfirmer;
        window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
        const rendu = await Codex.generer({ nom: 'Codex fictif' });
        window.SecuriteExportPreview.previewZipEtConfirmer = vrai;
        const o = new Uint8Array(await rendu.blob.arrayBuffer());
        let binaire = '';
        for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
        return btoa(binaire);
    });
    fs.writeFileSync(chemin, Buffer.from(b64, 'base64'));
}

/** Le geste, par sa fenêtre. */
async function anonymiser(page) {
    await page.evaluate(() => ouvrirBibliothequeTrimestreV2());
    await page.locator('#modalBibliothequeTrimestres [data-action="confirmerAnonymisation"][data-param="' + CLOS + '"]').dispatchEvent('click');
    const fenetre = page.locator('#overlay-cloture-trimestre');
    await fenetre.locator('[data-cloture="refuser"]').click();
    await fenetre.locator('[data-cloture="preparer-anonymisation"]').click();
    await expect(fenetre.locator('[data-cloture-note="anonymisation-prete"]')).toBeVisible();
    await fenetre.locator('#cloture-nom-retape').fill('Automne 2031');
    await fenetre.locator('[data-cloture="clore"]').click();
    await expect(fenetre).toHaveCount(0);
}

/** « Fusionner », par le menu du codex, jusqu'à la fin. */
async function fusionner(page, fichier) {
    await page.locator('#btn-codex').click();
    const item = page.locator('#codex-menu-fusionner');
    await expect(item).toBeVisible();
    const [choix] = await Promise.all([page.waitForEvent('filechooser'), item.click()]);
    await choix.setFiles(fichier);
}
async function confirmerLaFusion(page) {
    // Deux appareils neufs sèment chacun leur démo, avec leurs heures : ces différences-là se règlent « d'ici ».
    await expect(page.getByRole('button', { name: 'Fusionner', exact: true })).toBeVisible();
    const tout = page.locator('[data-fusion="tout"][data-cote="local"]');
    if (await tout.count()) await tout.click();
    await page.getByRole('button', { name: 'Fusionner', exact: true }).click();
    await expect(dialogue(page).getByRole('button', { name: 'Mettre à jour le codex', exact: true })).toBeVisible({ timeout: 30000 });
    await dialogue(page).getByRole('button', { name: 'Fermer', exact: true }).click();
    await page.evaluate(() => db.flush());
}
const ids = (page, c) => page.evaluate(async (k) => ((await db.get(k, [])) || []).map((x) => x.id).sort(), c);
const blobs = (page) => page.evaluate(() => db.listBlobIds());
const fiche = (page) => page.evaluate((CLOS) => db.getSync('trimestres', []).find((t) => t.id === CLOS) || null, CLOS);

/** Un second appareil : son espace, puis ce qu'on lui demande. */
async function autreAppareil(browser, geste) {
    const contexte = await browser.newContext();
    const page = await contexte.newPage();
    await demarrer(page);
    await geste(page);
    await contexte.close();
}

test.describe('Anonymiser et figer, puis réunir deux codex', () => {
    test('⭐ le geste emporte le fichier déposé et les traces hors du trimestre ; fusionner ou ouvrir le codex d\'avant ne ramène rien sans le dire', async ({ page, browser }) => {
        test.setTimeout(180000);
        const avant = path.join(dossier(), 'codex-avant.zip');
        await autreAppareil(browser, async (p) => { await remplir(p, true, ['INT_commune', 'INT_autre']); await ecrireLeCodex(p, avant); });

        await demarrer(page);
        await remplir(page, true, ['INT_commune', 'INT_ici']);
        const temoin = await toutLeNavigateur(page);
        NOMS.concat('PRODUCTION_TEMOIN', 'VIGNETTE_TEMOIN').forEach((n) => expect(temoin, 'témoin : ' + n).toContain(n));
        expect(await blobs(page)).toEqual(['FT_F1']);

        await anonymiser(page);
        const rienNeReste = async (quand) => {
            const reste = await toutLeNavigateur(page);
            NOMS.concat('PRODUCTION_TEMOIN', 'VIGNETTE_TEMOIN').forEach((n) => expect(reste, quand + ' : ' + n).not.toContain(n));
            expect(await blobs(page), quand).toEqual([]);
        };
        await rienNeReste('après le geste');
        await recharger(page);
        await rienNeReste('après le geste et un rechargement');
        const surnoms = await page.evaluate((CLOS) => JSON.stringify(db.getSync(CLOS + '_groupeEtudiants', [])), CLOS);

        await fusionner(page, avant);
        await expect(page.getByText('Automne 2031 est anonymisé : il ne se fusionne pas. Celui d\'ici reste tel qu\'il est.').first()).toBeVisible();
        await confirmerLaFusion(page);
        expect(await ids(page, ACTIF + '_interventions'), 'le reste de l\'autre codex est entré').toEqual(['INT_autre', 'INT_commune', 'INT_ici']);
        await recharger(page);
        await rienNeReste('après la fusion du codex d\'avant');
        expect(await page.evaluate((CLOS) => JSON.stringify(db.getSync(CLOS + '_groupeEtudiants', [])), CLOS)).toBe(surnoms);
        expect((await fiche(page)).anonymise.eleves).toBe(2);

        await page.evaluate(() => window.ouvrirModalImport());
        await page.setInputFiles('#fichierImport', avant);
        await expect(dialogue(page)).toContainText('Automne 2031 est anonymisé ici, mais ce codex le porte encore avec les noms des élèves : les noms reviendront.', { timeout: 30000 });
        await dialogue(page).getByRole('button', { name: 'Annuler', exact: true }).click();
        await expect(page.getByText('Import annulé : ton espace de travail n\'a pas été modifié.').first()).toBeVisible();
        await rienNeReste('après l\'ouverture annulée');
    });

    test('l\'inverse : le codex d\'après ne mêle aucun surnom à un trimestre resté nommé ; un appareil qui ne l\'a pas le reçoit figé', async ({ page, browser }) => {
        test.setTimeout(180000);
        const apres = path.join(dossier(), 'codex-apres.zip');
        await autreAppareil(browser, async (p) => {
            await remplir(p, true, ['INT_commune', 'INT_autre']);
            await anonymiser(p);
            await ecrireLeCodex(p, apres);
        });

        await demarrer(page);
        await remplir(page, true, ['INT_commune', 'INT_ici']);
        await fusionner(page, apres);
        await expect(page.getByText('Automne 2031 est anonymisé : il ne se fusionne pas.').first()).toBeVisible();
        await confirmerLaFusion(page);
        const ici = await page.evaluate((CLOS) => ({
            das: db.getSync(CLOS + '_groupeEtudiants', []).map((e) => e.da).sort(), evaluations: db.getSync(CLOS + '_evaluationsSauvegardees', []).map((e) => e.etudiantDA)
        }), CLOS);
        expect(ici).toEqual({ das: ['2031001', '2031002'], evaluations: ['2031001'] });
        expect((await fiche(page)).anonymise).toBeUndefined();
        expect(await blobs(page)).toEqual(['FT_F1']);
        expect(await ids(page, ACTIF + '_interventions')).toContain('INT_autre');

        await autreAppareil(browser, async (p) => {
            await remplir(p, false, ['INT_commune']);
            expect(await fiche(p)).toBeNull();
            await fusionner(p, apres);
            await confirmerLaFusion(p);
            await expect(p.getByText('il ne se fusionne pas')).toHaveCount(0);
            await recharger(p);
            expect((await fiche(p)).anonymise.eleves).toBe(2);
            const eleves = await p.evaluate((CLOS) => db.getSync(CLOS + '_groupeEtudiants', []), CLOS);
            expect(eleves).toHaveLength(2);
            eleves.forEach((e) => expect(e.da).toMatch(/^E-[A-Z0-9]{8}$/));
            expect(await p.evaluate((CLOS) => window.desarchiverTrimestre(CLOS).success, CLOS)).toBe(false);
            const reste = await toutLeNavigateur(p);
            NOMS.forEach((n) => expect(reste, n).not.toContain(n));
        });
    });
});

test.describe('Recevoir une production vaut remise', () => {
    test('⭐ A, C, P et la note restent les mêmes quand des productions sont déposées sans être évaluées', async ({ page }) => {
        test.setTimeout(180000);
        await entrerDansLaDemo(page);
        page.setDefaultTimeout(30000);
        const mesurer = () => page.evaluate(async () => {
            for (const k of await db.keys()) { if (/^demo_indices/.test(k)) await db.remove(k); }
            window.calculerEtSauvegarderIndicesAssiduite();
            window.calculerEtStockerIndicesCP();
            return db.getSync('demo_groupeEtudiants', []).map((e) => {
                const i = window.calculerTousLesIndices(e.da) || {};
                const d = window.calculerDetailsNoteFinale(e.da);
                return JSON.stringify({ groupe: e.groupe, A: i.A, C: i.C, P: i.P, note: d ? [d.noteFinale, d.note, d.noteSur100, d.niveau] : null });
            }).sort();
        });
        // Des évaluations partent, des dépôts sans évaluation prennent leur place : la réception seule vaut remise.
        const depots = await page.evaluate(async () => {
            const toutes = db.getSync('demo_evaluationsSauvegardees', []);
            const otees = toutes.filter((e, i) => i % 5 === 0 && e.etudiantDA && e.productionId);
            await db.set('demo_evaluationsSauvegardees', toutes.filter((e) => otees.indexOf(e) === -1));
            await db.set('demo_fichiersTravaux', []);
            return otees.map((e, i) => ({ id: 'FT_DEPOT_' + i, etudiantDA: e.etudiantDA, productionId: e.productionId, groupeCoursId: e.groupeCoursId, nomFichier: 'depot-' + e.etudiantDA + '.pdf', dateImport: '2026-10-02T14:00:00.000Z' }));
        });
        expect(depots.length).toBeGreaterThan(5);
        const sansDepots = await mesurer();
        await page.evaluate(async (d) => { await db.set('demo_fichiersTravaux', d); await db.flush(); }, depots);
        await recharger(page);
        const avant = await mesurer();
        expect(avant, 'témoin : les dépôts changent les indices ; sans eux, l\'essai ne mesurerait rien').not.toEqual(sansDepots);

        await page.evaluate(async () => {
            const donnees = {};
            for (const k of await window.AnonymiserTrimestre.clesDuTrimestre('demo')) { const v = await db.get(k, null); if (v !== null && v !== undefined) donnees[k] = v; }
            const s = window.CodexDataAnonyme.construireSurPlace({ trimestre: 'demo', donnees }, {});
            for (const k of s.aDetruire) await db.remove(k);
            for (const k of Object.keys(s.donnees)) await db.set(k, s.donnees[k]);
            await db.flush();
        });
        await recharger(page);
        const fiches = await page.evaluate(() => db.getSync('demo_fichiersTravaux', []));
        expect(fiches).toHaveLength(depots.length);
        fiches.forEach((f) => { expect(f.etudiantDA).toMatch(/^E-/); expect(f).not.toHaveProperty('nomFichier'); });
        expect(await mesurer()).toEqual(avant);
    });
});
