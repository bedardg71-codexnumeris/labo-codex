import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// 22 déc. 2026 — UNE DEMANDE DE STOCKAGE PERMANENT SANS RÉPONSE NE RETIENT RIEN.
//
// Sous Firefox, `navigator.storage.persist()` pose une invite à l'utilisateur, et sa promesse reste en
// attente tant que personne n'y répond (verdict Firefox 150 du 20 déc. 2026, cause prouvée par les
// préférences dom.storageManager.prompt.testing / .allow). Luciole l'attendait à deux endroits :
//  - au démarrage du rangement des productions reçues (js/travaux-stockage.js) : Annoter et Évaluer
//    ne trouvaient plus rien ;
//  - à l'ouverture d'un codex (js/codex.js) : l'ouverture restait muette, sans message.
//
// CE QUE CE BANC JUGE, dans tout navigateur : `persist()` y est doublé par une promesse qui ne répond
// JAMAIS (le pire cas de Firefox, rendu identique sous WebKit et Chromium), puis le vrai geste est joué :
//  (1) un codex choisi dans la case « Ouvrir une configuration partagée… » s'ouvre, ses données arrivent ;
//  (2) Annoter liste la production reçue et l'ouvre.
// Joué sous Firefox (tests/playwright.firefox.config.js, sans préférence d'invite), le doublage ne
// change rien : la vraie promesse y reste en attente d'elle-même.
//
// CE QU'IL NE JUGE PAS : l'invite réelle de Firefox (où elle apparaît, ce qu'un refus laisse), à voir
// sur un vrai Firefox. Noms fictifs (règle 6).

const MARQUEUR = 'a2031_groupeEtudiants';
const GROUPE_FICTIF = [{ da: '9000001', nom: 'Fictif', prenom: 'Alix', groupe: '00001' }];
const NOM_CODEX = 'Codex du banc';
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

/** `persist()` ne répond jamais ; `persisted()` dit « non », pour que la demande parte. Posé AVANT tout script. */
async function persistSansReponse(cible) {
    await cible.addInitScript(() => {
        window.__persistDemande = 0;
        const vrai = navigator.storage;
        const faux = {
            persisted: async () => false,
            persist: () => { window.__persistDemande += 1; return new Promise(() => {}); },
            estimate: () => (vrai && vrai.estimate ? vrai.estimate() : Promise.resolve({ usage: 0, quota: 1024 * 1024 * 1024 })),
            getDirectory: () => (vrai && vrai.getDirectory ? vrai.getDirectory() : Promise.reject(new Error('absent')))
        };
        Object.defineProperty(navigator, 'storage', { configurable: true, value: faux });
    });
}

async function demarrer(page) {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
}

test.describe('persist() sans réponse (Firefox) ne retient ni l\'ouverture d\'un codex ni Annoter', () => {
    test('(1) un codex choisi dans la case s\'ouvre pendant que persist() attend encore', async ({ page, browser }) => {
        test.setTimeout(120000);
        page.setDefaultTimeout(15000);
        // Le codex du banc : le vrai `Codex.generer`, sur un jeu fictif, dans un premier espace.
        const fichier = test.info().outputPath('codex-du-banc.zip');
        await demarrer(page);
        const base64 = await page.evaluate(async ({ cle, groupe, nom }) => {
            db.setSync(cle, groupe);
            await db.flush();
            window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
            const rendu = await Codex.generer({ nom });
            const octets = new Uint8Array(await rendu.blob.arrayBuffer());
            let binaire = '';
            for (let i = 0; i < octets.length; i += 0x8000) binaire += String.fromCharCode.apply(null, octets.subarray(i, i + 0x8000));
            return btoa(binaire);
        }, { cle: MARQUEUR, groupe: GROUPE_FICTIF, nom: NOM_CODEX });
        fs.writeFileSync(fichier, Buffer.from(base64, 'base64'));

        // Un espace NEUF (autre contexte), où persist() ne répondra jamais.
        const contexte = await browser.newContext();
        await persistSansReponse(contexte);
        const neuve = await contexte.newPage();
        neuve.setDefaultTimeout(15000);
        const dialogues = [];
        neuve.on('dialog', (d) => { dialogues.push(d.message()); d.accept().catch(() => {}); });
        await demarrer(neuve);
        expect(await neuve.evaluate((cle) => db.get(cle, null), MARQUEUR), 'témoin : l\'espace neuf n\'a pas le jeu fictif').toBeNull();

        await neuve.evaluate(() => { afficherSection('reglages'); });
        await neuve.evaluate(() => { afficherSousSection('reglages-donnees'); });
        const avant = await neuve.evaluate(() => window.__persistDemande);
        await neuve.locator('#reglages-donnees [data-action="ouvrirModalImport"]').click();
        await expect(neuve.locator('#modalImport')).toBeVisible();
        await neuve.setInputFiles('#fichierImport', fichier);

        // La confirmation du menu Codex : la fenêtre qui propose de recharger, avec le nom du fichier.
        const fenetre = neuve.locator('#overlay-ui-dialogue [role="dialog"]');
        await expect(fenetre.getByRole('button', { name: 'Recharger', exact: true })).toBeVisible({ timeout: 30000 });
        await expect(fenetre).toContainText('Codex chargé depuis « codex-du-banc.zip »');
        const etat = await neuve.evaluate(async (cle) => ({
            groupe: await db.get(cle, null),
            codex: { actif: Codex.etat().actif === true, nom: Codex.etat().nom || null },
            demandes: window.__persistDemande
        }), MARQUEUR);
        expect(etat.groupe, 'les données du codex sont dans l\'espace').toEqual(GROUPE_FICTIF);
        expect(etat.codex).toEqual({ actif: true, nom: NOM_CODEX });
        expect(etat.demandes - avant, 'témoin : l\'ouverture a bien demandé persist(), resté sans réponse').toBe(1);
        expect(dialogues, 'aucune alerte').toEqual([]);
        await contexte.close();
    });

    test('(2) Annoter liste la production reçue et l\'ouvre pendant que persist() attend encore', async ({ page }) => {
        test.setTimeout(120000);
        page.setDefaultTimeout(15000);
        await persistSansReponse(page);
        await page.goto(indexHtml);
        await page.waitForFunction(() => window.dbReady === true && window.travauxUI && window.travauxStockage
            && typeof window.travauxUI.ouvrirFichier === 'function', null, { timeout: 30000 });
        await page.evaluate(({ png }) => {
            // security-ok: fixtures littérales du banc, aucune source externe.
            const T = 'tpersist', GC = 'GCpersist', coursId = 'cours-persist';
            if (window.backupReminder) window.backupReminder.desactiverRappels();
            window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre fictif', annee: 2026, session: 'A', actif: true }]);
            window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Écriture et littérature' }]);
            window.db.setSync(T + '_groupesCours', [{ id: GC, trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'sommative', actif: true }]);
            window.trimestreActif = T;
            window.db.setSync('trimestreActif', T);
            window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: GC });
            window.db.setSync('groupeCoursActif', { id: GC, trimestreId: T });
            window.db.setSync(T + '_productions', [{ id: 'ppersist', titre: 'Analyse', type: 'travail', ponderation: 60, coursId, groupeCoursId: GC }]);
            window.db.setSync(T + '_groupeEtudiants', [{ da: 'TESTPERSIST', nom: 'Fictif', prenom: 'Alpha', groupe: '01', coursId, groupeCoursId: GC }]);
            window.db.setSync(T + '_fichiersTravaux', [{
                id: 'FTpersist', etudiantDA: 'TESTPERSIST', productionId: 'ppersist', coursId, groupeCoursId: GC, nomFichier: 'FICTIF_Analyse.png',
                typeMIME: 'image/png', tailleFichier: 70, nombrePages: 1, stockage: 'indexeddb', thumbnailDataUrl: '',
                dateImport: '2026-10-01T12:00:00.000Z', dateModification: '2026-10-01T12:00:00.000Z', source: 'import-local', importePar: 'single', statut: 'present'
            }]);
            const blob = new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: 'image/png' });
            const original = window.travauxStockage.recupererBlob;
            window.travauxStockage.recupererBlob = async function (id) { return id === 'FTpersist' ? blob : original.apply(this, arguments); };
        }, { png: PNG });

        await page.evaluate(() => window.naviguerVers('evaluations', 'annoter'));
        await page.waitForFunction(() => !!document.querySelector('#evaluations-contenu-fichiers [data-fichier-id="FTpersist"]'), null, { timeout: 15000 });
        await page.evaluate(() => window.travauxUI.ouvrirFichier('FTpersist'));
        await page.waitForFunction(() => (window.travauxVisionneuse.getFichierActuel() || {}).id === 'FTpersist', null, { timeout: 10000 });
        expect(await page.evaluate(() => window.__persistDemande), 'témoin : le démarrage a bien demandé persist(), resté sans réponse').toBeGreaterThanOrEqual(1);
    });
});
