import { test, expect } from '@playwright/test';
import { repondreRemplacer, repondreRemplacerSiDemande } from './harness/question-avant-de-remplacer.js';
import JSZip from 'jszip';
import { attendreApplication } from './harness/attendre-application.js';
import { ouvrirEspaceVide, peuplerUnTrimestreReel, enDemo, releve, ecarts } from './harness/deux-temps-de-banc.js';

// =======================================================================
// 1.281, LOT A — LA DÉMO ET L'OUVERTURE D'UN CODEX (20 DÉCEMBRE 2026)
// =======================================================================
// Consigne : `plans de travail/CONSIGNE-2026-12-20-lots-1.281.md`. Rapport :
// `plans de travail/RAPPORT-2026-12-20-lot-a-demo-et-ouverture.md`. Défauts vécus par Grégoire sur l'iPad
// les 24 et 25 nov. 2026.
//
//   #1312 · ouvrir un codex pendant la démo QUITTE la démo d'office (décision du 18 déc.) : après les
//           confirmations, avant la première écriture. Un refus d'avant laisse la démo intacte.
//   #1313 · à « Remplacer », ce que le fichier ne porte pas est retiré d'office, dans le périmètre de la purge
//           de #336 : clés d'un trimestre, fichiers non référencés. Jamais les globales, jamais la démo
//           installée. Une ouverture incomplète ne retire rien.
//   #1314 · la fenêtre « Ce fichier ne parle pas des mêmes cours » (texte validé le 20 déc.).
//   #1308 · dans la démo seulement, le groupe « Par standards » le dit dans son libellé.
//
// LE MATÉRIEL. Le codex A est écrit par le vrai `Codex.generer`, depuis un espace peuplé par les formulaires
// du Cadre (Automne 2026, 601-101-MQ, gr. 00001). Le codex B est le même fichier dont le cours a changé
// d'identité et de sigle (601-102-MQ) : A et B ne portent aucun cours commun pour Automne 2026.
//
// CE QUE CE BANC NE JUGE PAS : le sélecteur de fichiers de Chrome est remplacé par une fausse poignée ; la
// case de Réglages › Données reçoit un vrai fichier. Sous WebKit (balayage du Mac, 20 déc. 2026), les images de
// #1313 vivent dans le sessionStorage : le WebKit éphémère de Playwright refuse un Blob dans IndexedDB
// (« IndexedDB transaction error » au premier `stockerBlob`). Le chemin `travauxStockage` et la purge restent
// les vrais ; le vrai magasin de Safari et de l'iPad n'est pas jugé ici.

const SIGLE_A = '601-101-MQ';
const SIGLE_B = '601-102-MQ';
const PNG_1PX = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

/** L'espace A, par les formulaires ; rend le codex A (octets) et l'identifiant de son cours. */
async function peuplerEtEcrireA(page) {
    await ouvrirEspaceVide(page);
    await peuplerUnTrimestreReel(page);
    const rendu = await page.evaluate(async () => {
        window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
        const codex = await Codex.generer({ nom: 'Codex A du banc' });
        const o = new Uint8Array(await codex.blob.arrayBuffer());
        let binaire = '';
        for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
        return { b64: btoa(binaire), coursId: db.getSync('cours', [])[0].id };
    });
    return { octets: Buffer.from(rendu.b64, 'base64'), coursId: rendu.coursId };
}

/** Le codex B : celui de A, où le cours a une autre identité et un autre sigle. `retoucher` ajoute des clés. */
async function deriverB(a, retoucher = null) {
    const zip = await JSZip.loadAsync(a.octets);
    const brut = await zip.file('donnees.json').async('string');
    expect(brut.includes(a.coursId), 'témoin : le codex A cite son cours').toBe(true);
    const donnees = JSON.parse(brut.split(a.coursId).join('COURS_B_DU_BANC').split(SIGLE_A).join(SIGLE_B));
    if (retoucher) retoucher(donnees);
    zip.file('donnees.json', JSON.stringify(donnees));
    return zip.generateAsync({ type: 'nodebuffer' });
}

/** Le geste du menu dans Chrome : le sélecteur rend la poignée du fichier choisi. */
async function ouvrirParLeMenu(page, octets, nom) {
    await page.evaluate(({ b64, nom }) => {
        const o = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const leFichier = new File([o], nom, { type: 'application/zip' });
        window.showOpenFilePicker = async () => [{ kind: 'file', name: nom, getFile: async () => leFichier }];
        window.__ouverture = Codex.actionOuvrir();
    }, { b64: octets.toString('base64'), nom });
}

/** Le geste de la case : Réglages › Données, « Ouvrir une configuration partagée… », le fichier. */
async function ouvrirParLaCase(page, octets, nom) {
    await page.evaluate(() => { afficherSection('reglages'); afficherSousSection('reglages-donnees'); });
    await expect(page.locator('#reglages-donnees [data-action="ouvrirModalImport"]')).toBeVisible();
    await page.locator('#reglages-donnees [data-action="ouvrirModalImport"]').click();
    await expect(page.locator('#modalImport')).toBeVisible();
    await page.setInputFiles('#fichierImport', { name: nom, mimeType: 'application/zip', buffer: octets });
}

// Le magasin du banc du parcours 4 (parcours-4-recevoir-et-rendre-2026-11-09.spec.js), à l'identique : sous
// WebKit seulement, posé avant le premier chargement, il survit au rechargement de la page.
async function magasinDeCopiesDuBanc(page) {
    if (page.context().browser().browserType().name() !== 'webkit') return;
    await page.addInitScript(() => {
        const CLE = '__banc_copies';
        const lire = () => { try { return JSON.parse(sessionStorage.getItem(CLE) || '{}'); } catch (e) { return {}; } };
        const ecrire = (o) => sessionStorage.setItem(CLE, JSON.stringify(o));
        const brancher = (db) => {
            db.storeBlob = async (enr) => {
                const u = new Uint8Array(await enr.blob.arrayBuffer());
                let bin = ''; for (let i = 0; i < u.length; i++) bin += String.fromCharCode(u[i]);
                const o = lire(); o[enr.id] = Object.assign({}, enr, { blob: null, b64: btoa(bin), type: enr.blob.type }); ecrire(o);
            };
            db.getBlob = async (id) => {
                const r = lire()[id]; if (!r) return null;
                const bin = atob(r.b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
                const enr = Object.assign({}, r, { blob: new Blob([u], { type: r.type }) }); delete enr.b64; delete enr.type; return enr;
            };
            db.deleteBlob = async (id) => { const o = lire(); delete o[id]; ecrire(o); };
            db.listBlobIds = async () => Object.keys(lire());
        };
        let interne;
        Object.defineProperty(window, 'db', { configurable: true, get: () => interne, set: (v) => { interne = v; if (v) brancher(v); } });
    });
}

const bouton = (page, nom) => page.getByRole('button', { name: nom, exact: true });
const bande = (page) => page.locator('#bandeau-demo');
const garde = (page) => page.getByText('Ce fichier ne parle pas des mêmes cours', { exact: true });
const ouvert = (page, nom) => page.getByText('Codex chargé depuis « ' + nom + ' »');
const groupeChoisi = (page) => page.evaluate(() => {
    const o = document.querySelector('#selectGroupeCoursHeader option:checked');
    return o ? (o.getAttribute('data-principal') || '').replace(/\u00a0/g, ' ') : null;
});

async function entrerDansLaDemo(page) {
    await page.evaluate(() => activerModeDemo());
    await expect.poll(() => enDemo(page)).toBe(true);
    await expect(bande(page)).toBeVisible();
}

/** L'entrée dans la démo finit d'écrire ses dérivées (indices, captures) : le relevé pris une fois qu'elles n'écrivent plus. */
async function releveStable(page) {
    // Sous WebKit (balayage du Mac, 20 déc. 2026), l'aperçu du tableau de bord écrit `demo_indicesPatternsRaI`
    // après que deux relevés à 500 ms se sont trouvés égaux : le relevé d'avant ne le portait pas, et « rien n'a
    // bougé » rougissait sur cette seule clé. On attend donc qu'il soit écrit avant de juger le relevé stable.
    await expect.poll(() => page.evaluate(() => db.getSync('demo_indicesPatternsRaI', null) !== null),
        { timeout: 20000, message: 'l\'indice des patterns de la démo est écrit' }).toBe(true);
    let precedent = await releve(page);
    await expect.poll(async () => {
        const suivant = await releve(page);
        const stable = ecarts(precedent, suivant, () => true).length === 0;
        precedent = suivant;
        return stable;
    }, { intervals: [500], timeout: 20000, message: 'le relevé se stabilise' }).toBe(true);
    return precedent;
}

/** Après l'ouverture : la fenêtre de rechargement refermée, puis la page rechargée comme le ferait « Recharger ». */
async function finirEtRecharger(page) {
    await bouton(page, 'Annuler').click();
    await page.evaluate(() => window.__ouverture);
    await page.reload();
    await attendreApplication(page);
}

/** Hors de la démo, sur les données du fichier A. */
async function attendreLEspaceDeA(page) {
    expect(await enDemo(page), 'la démo est quittée').toBe(false);
    expect(await page.evaluate(() => db.getSync('demo-actif', null)), '`demo-actif` est retiré de l\'appareil').toBeNull();
    expect(await page.evaluate(() => db.getSync('demo-etat-precedent', null))).toBeNull();
    await expect(bande(page), 'plus de bande verte').toBeHidden();
    expect(await page.evaluate(() => db.getSync('trimestreActif', null))).toBe('a2026');
    expect((await page.evaluate(() => db.getSync('trimestres', []))).map((t) => t.id), 'le trimestre de la démo n\'est plus au registre').toEqual(['a2026']);
    expect(await groupeChoisi(page), 'un groupe du fichier est choisi').toBe(SIGLE_A + ' · gr. 00001');
}

test.describe('#1312 · ouvrir un codex pendant la démo quitte la démo', () => {
    for (const [voie, ouvrir] of [['le menu', ouvrirParLeMenu], ['la case de Réglages › Données', ouvrirParLaCase]]) {
        test(`par ${voie} : plus de bande, \`demo-actif\` retiré, un groupe du fichier`, async ({ page }) => {
            test.setTimeout(240000);
            page.setDefaultTimeout(20000);
            const a = await peuplerEtEcrireA(page);
            await ouvrirEspaceVide(page);            // un autre espace, vide : celui qui explore la démo
            await entrerDansLaDemo(page);

            await ouvrir(page, a.octets, 'codex-a.zip');
            await repondreRemplacerSiDemande(page, ouvert(page, 'codex-a.zip'));   // l'espace « vide » garde le trimestre de A dans Chromium
            await expect(ouvert(page, 'codex-a.zip')).toBeVisible({ timeout: 60000 });
            // Avant même de recharger : la démo est quittée, l'appareil ne la dit plus ouverte.
            expect(await page.evaluate(() => db.getSync('demo-actif', null))).toBeNull();
            await expect(bande(page)).toBeHidden();
            await bouton(page, 'Annuler').click();
            await page.reload();
            await attendreApplication(page);
            await attendreLEspaceDeA(page);
            // La démo installée, elle, reste : on y rentre comme avant.
            expect(await page.evaluate(() => (db.getSync('demo_groupesCours', []) || []).length)).toBeGreaterThan(0);
        });
    }

    test('annuler à la garde laisse la démo intacte ; « Remplacer » la quitte', async ({ page }) => {
        test.setTimeout(240000);
        page.setDefaultTimeout(20000);
        const a = await peuplerEtEcrireA(page);
        const b = await deriverB(a);
        await entrerDansLaDemo(page);                // l'espace A, sa démo ouverte
        const avant = await releveStable(page);

        await ouvrirParLeMenu(page, b, 'codex-b.zip');
        await expect(garde(page)).toBeVisible({ timeout: 30000 });
        await bouton(page, 'Annuler').click();
        await page.evaluate(() => window.__ouverture);
        expect(await enDemo(page), 'la démo reste ouverte').toBe(true);
        await expect(bande(page)).toBeVisible();
        expect(ecarts(avant, await releve(page), () => true), 'rien n\'a bougé, ni dans la démo ni hors d\'elle').toEqual([]);

        await ouvrirParLeMenu(page, b, 'codex-b.zip');
        await expect(garde(page)).toBeVisible({ timeout: 30000 });
        await bouton(page, 'Remplacer').click();
        await expect(ouvert(page, 'codex-b.zip')).toBeVisible({ timeout: 60000 });
        expect(await page.evaluate(() => db.getSync('demo-actif', null))).toBeNull();
        await expect(bande(page)).toBeHidden();
        await finirEtRecharger(page);
        expect(await enDemo(page)).toBe(false);
        expect(await groupeChoisi(page)).toBe(SIGLE_B + ' · gr. 00001');
    });
});

test.describe('#1312, suite · fusionner pendant la démo quitte la démo (décision du 20 déc.)', () => {
    const fenetre = (page) => page.getByRole('dialog').filter({ hasText: 'Fusionner avec un codex' });

    /** L'espace A, son codex actif (la fusion l'exige), la démo ouverte ; la fusion avec B menée jusqu'à la fenêtre des choix. */
    async function jusquAuxChoix(page) {
        const a = await peuplerEtEcrireA(page);
        const b = await deriverB(a);
        await ouvrirParLeMenu(page, a.octets, 'codex-a.zip');
        await repondreRemplacer(page);               // l'espace A n'est encore dans aucun codex
        await expect(ouvert(page, 'codex-a.zip')).toBeVisible({ timeout: 60000 });
        await finirEtRecharger(page);
        await entrerDansLaDemo(page);
        const avant = await releveStable(page);
        const choix = page.waitForEvent('filechooser');
        await page.evaluate(() => { window.__fusion = Codex.actionFusionner(); });
        await (await choix).setFiles({ name: 'codex-b.zip', mimeType: 'application/zip', buffer: b });
        await expect(garde(page)).toBeVisible({ timeout: 30000 });
        await expect(page.getByText('« Fusionner » réunira deux espaces qui ne parlent pas des mêmes cours.')).toBeVisible();
        await bouton(page, 'Fusionner').click();
        await expect(fenetre(page).getByText('Différent des deux côtés')).toBeVisible({ timeout: 30000 });
        return avant;
    }

    test('la fenêtre compare l\'espace réel, pas la démo ; la fusion faite, la démo est quittée et rien d\'elle n\'est écrit', async ({ page }) => {
        test.setTimeout(240000);
        page.setDefaultTimeout(20000);
        const avant = await jusquAuxChoix(page);
        const texte = await fenetre(page).innerText();
        expect(texte, 'aucune ligne ne vient de la démo').not.toMatch(/demo-cours|Démo|601-998-DM/);
        expect(await enDemo(page), 'avant de confirmer, la démo est encore ouverte').toBe(true);

        await bouton(page, 'Tout prendre de l\'autre codex').click();
        await fenetre(page).getByRole('button', { name: 'Fusionner', exact: true }).click();
        await expect(page.getByText('Fusion terminée.')).toBeVisible({ timeout: 60000 });
        await fenetre(page).getByRole('button', { name: 'Fermer', exact: true }).click();
        await page.evaluate(() => window.__fusion);

        expect(await enDemo(page), 'la démo est quittée').toBe(false);
        expect(await page.evaluate(() => db.getSync('demo-actif', null))).toBeNull();
        await expect(bande(page)).toBeHidden();
        const apres = await page.evaluate(() => ({
            trimestres: (db.getSync('trimestres', []) || []).map((t) => t.id),
            coursDeLaDemo: (db.getSync('cours', []) || []).filter((c) => c.isDemo).map((c) => c.id),
            sigles: (db.getSync('cours', []) || []).map((c) => c.codeCours).sort(),
            seancesDeLaDemo: db.getSync('seancesCompletes_gc_GC_DEMO', null)
        }));
        expect(apres.trimestres, 'le trimestre de la démo n\'est pas entré dans les données').toEqual(['a2026']);
        expect(apres.coursDeLaDemo, 'aucun cours de la démo dans la liste réelle').toEqual([]);
        expect(apres.sigles, 'les deux cours réels sont réunis').toEqual([SIGLE_A, SIGLE_B]);
        expect(apres.seancesDeLaDemo, 'les séances de la démo ne sont pas réécrites').toBeNull();
        // En base, hors des cartouches de la démo : une sortie ordinaire de la démo les retire déjà (mesuré sur `main` le
        // 20 déc. 2026, l'entrée les repose) ; ce banc ne juge que ce que la fusion ajouterait à cette sortie.
        expect(ecarts(avant, await releve(page), (k) => /^db:demo_/.test(k) && !/^db:demo_cartouches_/.test(k)),
            'la démo installée est telle qu\'une sortie ordinaire la laisse').toEqual([]);
    });

    test('annuler à la fenêtre des choix laisse la démo intacte', async ({ page }) => {
        test.setTimeout(240000);
        page.setDefaultTimeout(20000);
        const avant = await jusquAuxChoix(page);
        await fenetre(page).getByRole('button', { name: 'Annuler', exact: true }).click();
        await page.evaluate(() => window.__fusion);
        expect(await enDemo(page)).toBe(true);
        await expect(bande(page)).toBeVisible();
        expect(ecarts(avant, await releve(page), () => true), 'rien n\'a bougé').toEqual([]);
    });
});

test.describe('#1314 · la fenêtre « Ce fichier ne parle pas des mêmes cours »', () => {
    test('ouverture : sigles, nom du trimestre, date en lettres ; aucun identifiant interne', async ({ page }) => {
        test.setTimeout(240000);
        page.setDefaultTimeout(20000);
        const a = await peuplerEtEcrireA(page);
        const b = await deriverB(a);
        await ouvrirParLeMenu(page, b, 'codex-b.zip');
        await expect(garde(page)).toBeVisible({ timeout: 30000 });
        const message = (await page.getByText('Aucun cours n\'est commun aux deux.').textContent()).replace(/\u00a0/g, ' ');
        // L'horloge du banc est au 10 nov. 2026 : le codex A vient d'y être écrit.
        expect(message).toBe(
            'Fichier : « codex-b.zip », modifié le 10 novembre 2026.\n\n' +
            'Pour Automne 2026, ce fichier porte ' + SIGLE_B + ' ; ton espace porte ' + SIGLE_A + '. Aucun cours n\'est commun aux deux.\n\n' +
            'Ce fichier vient peut-être d\'un autre appareil ou d\'une ancienne sauvegarde. « Remplacer » met son contenu à la place ' +
            'de ton espace : ce que ton espace porte et que le fichier n\'a pas sera retiré.\n\n' +
            '« Annuler » ne touche à rien.');
        expect(message).not.toContain(a.coursId);
        expect(message).not.toMatch(/COURS_B_DU_BANC|a2026|MODÈLE|juin/);
        await expect(bouton(page, 'Remplacer')).toBeVisible();
        await bouton(page, 'Annuler').click();
        await page.evaluate(() => window.__ouverture);
    });
});

test.describe('#1313 · à « Remplacer », ce que le fichier ne porte pas est retiré', () => {
    test.beforeEach(async ({ page }) => { await magasinDeCopiesDuBanc(page); });

    /** Les résidus d'un espace d'avant, et ce que la purge ne doit jamais toucher. */
    async function semer(page) {
        await page.evaluate(async (png) => {
            const image = () => new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: 'image/png' });
            // Des résidus : un autre trimestre, une clé du même trimestre, une image que rien ne cite.
            db.setSync('h2030_evaluationsSauvegardees', [{ id: 'EVAL_residu', etudiantDA: '2390001' }]);
            db.setSync('h2030_productions', [{ id: 'PROD_residu', titre: 'Production d\'un autre codex' }]);
            db.setSync('a2026_cleDUnAutreCodex', [{ id: 'X' }]);
            await travauxStockage.stockerBlob('FT_residu', image(), '2390001', 'PROD_residu', { notifier: false });
            // Ce que la purge ne touche jamais : les clés globales (ici une bibliothèque et un réglage que le fichier ne
            // porte pas ; celles qu'il porte sont remplacées par les siennes, comme avant). Et le plan d'avant #1313 (stock).
            db.setSync('cartouches_GRILLE_DU_BANC', [{ id: 'CART_du_banc', nom: 'Cartouche fictive' }]);   // que le fichier ne porte pas
            db.setSync('reglageGlobalDuBanc', 'gardé');
            db.setSync('_codex_planPurge336', { plan: { clesOrphelines: ['h2030_productions'], blobsOrphelins: [] }, date: '2026-06-11' });
            // La démo installée, avec une copie qu'on y a importée.
            db.setSync('demo_fichiersTravaux', (db.getSync('demo_fichiersTravaux', []) || []).concat([
                { id: 'FT_demo_du_banc', nomFichier: 'copie.png', typeMIME: 'image/png', etudiantDA: '9700001', productionId: 'PROD_DEMO_STD_MARINE' }]));
            await travauxStockage.stockerBlob('FT_demo_du_banc', image(), '9700001', 'PROD_DEMO_STD_MARINE', { notifier: false });
            await db.flush();
        }, PNG_1PX);
        expect((await page.evaluate(() => db.listBlobIds())).sort(), 'témoin : les deux images sont au magasin').toEqual(['FT_demo_du_banc', 'FT_residu']);
        expect(await page.evaluate(() => (db.getSync('demo_groupesCours', []) || []).length), 'témoin : la démo est installée').toBeGreaterThan(0);
    }
    const etat = (page) => page.evaluate(async () => ({
        evaluations: await db.get('h2030_evaluationsSauvegardees', null),
        productions: await db.get('h2030_productions', null),
        cleDuTrimestre: await db.get('a2026_cleDUnAutreCodex', null),
        images: (await db.listBlobIds()).sort(),
        bibliotheque: await db.get('cartouches_GRILLE_DU_BANC', null),
        reglage: await db.get('reglageGlobalDuBanc', null),
        preferences: await db.get('preferencesUtilisateur', null),
        planDAvant: await db.get('_codex_planPurge336', null),
        copiesDeLaDemo: ((await db.get('demo_fichiersTravaux', [])) || []).map((f) => f.id),
        groupesDeLaDemo: ((await db.get('demo_groupesCours', [])) || []).length
    }));

    test('un second fichier par-dessus un premier : ni évaluation ni image orpheline ; bibliothèques, préférences et démo intactes', async ({ page }) => {
        test.setTimeout(240000);
        page.setDefaultTimeout(20000);
        const a = await peuplerEtEcrireA(page);
        const b = await deriverB(a);
        await semer(page);
        const avant = await etat(page);

        await ouvrirParLeMenu(page, b, 'codex-b.zip');
        await expect(garde(page)).toBeVisible({ timeout: 30000 });
        await bouton(page, 'Remplacer').click();
        await expect(ouvert(page, 'codex-b.zip')).toBeVisible({ timeout: 60000 });
        await finirEtRecharger(page);

        const apres = await etat(page);
        expect(apres.evaluations, 'l\'évaluation d\'un autre trimestre est retirée').toBeNull();
        expect(apres.productions).toBeNull();
        expect(apres.cleDuTrimestre, 'une clé du même trimestre que le fichier ne porte pas est retirée').toBeNull();
        expect(apres.images, 'l\'image que rien ne cite est retirée ; celle de la démo reste').toEqual(['FT_demo_du_banc']);
        expect(apres.bibliotheque, 'une bibliothèque que le fichier ne porte pas n\'est jamais touchée').toEqual([{ id: 'CART_du_banc', nom: 'Cartouche fictive' }]);
        expect(apres.reglage, 'une clé globale que le fichier ne porte pas n\'est jamais touchée').toBe('gardé');
        expect(apres.preferences, 'les préférences ne sont pas retirées (le fichier porte les siennes)').not.toBeNull();
        expect(apres.copiesDeLaDemo, 'la démo installée est intacte').toEqual(avant.copiesDeLaDemo);
        expect(apres.groupesDeLaDemo).toBe(avant.groupesDeLaDemo);
        expect(apres.planDAvant, 'stock : le plan gardé pour la console est retiré').toBeNull();
        // Le fichier, lui, est ouvert.
        expect(await groupeChoisi(page)).toBe(SIGLE_B + ' · gr. 00001');
    });

    test('ouverture incomplète (une copie manque au fichier) : rien n\'est retiré', async ({ page }) => {
        test.setTimeout(240000);
        page.setDefaultTimeout(20000);
        const a = await peuplerEtEcrireA(page);
        const b = await deriverB(a, (donnees) => {
            donnees.a2026_fichiersTravaux = [{ id: 'FT_absent_du_fichier', nomFichier: 'copie.png', typeMIME: 'image/png',
                etudiantDA: '2390001', productionId: 'PROD_fictive', blobStatut: 'present' }];
        });
        await semer(page);
        const avant = await etat(page);

        await ouvrirParLeMenu(page, b, 'codex-b.zip');
        await expect(garde(page)).toBeVisible({ timeout: 30000 });
        await bouton(page, 'Remplacer').click();
        await expect(bouton(page, 'Recharger')).toBeVisible({ timeout: 60000 });
        await expect(ouvert(page, 'codex-b.zip'), 'témoin : l\'ouverture n\'est pas dite complète').toHaveCount(0);
        await bouton(page, 'Annuler').click();
        await page.evaluate(() => window.__ouverture);

        const apres = await etat(page);
        expect(apres.evaluations).toEqual(avant.evaluations);
        expect(apres.productions).toEqual(avant.productions);
        expect(apres.cleDuTrimestre).toEqual(avant.cleDuTrimestre);
        expect(apres.images).toEqual(['FT_demo_du_banc', 'FT_residu']);
    });
});

test.describe('#1308 · le groupe « Par standards » de la démo le dit', () => {
    const libelles = (page) => page.evaluate(() => [...document.querySelectorAll('#selectGroupeCoursHeader optgroup[label="Groupe-cours"] option')]
        .map((o) => [o.value, (o.getAttribute('data-principal') || '').replace(/\u00a0/g, ' ')]));

    test('dans la démo : « 601-998-DM · gr. 00003 · Par standards », les autres groupes inchangés ; hors de la démo : rien', async ({ page }) => {
        test.setTimeout(240000);
        page.setDefaultTimeout(20000);
        await ouvrirEspaceVide(page);
        await peuplerUnTrimestreReel(page);
        expect(await libelles(page), 'hors de la démo').toEqual([[expect.any(String), SIGLE_A + ' · gr. 00001']]);

        await entrerDansLaDemo(page);
        expect(await libelles(page)).toEqual([
            ['GC_DEMO', '601-101 · gr. 0demo'],
            ['GC_DEMO_STD', '601-998-DM · gr. 00003 · Par standards'],
            ['GC_DEMO_ORTHO', 'Orthopédagogie (démo) · gr. 00001']]);
        // Choisi, il se lit de même dans l'en-tête.
        await page.selectOption('#selectGroupeCoursHeader', 'GC_DEMO_STD');
        await expect(page.locator('#groupe-affichage-principal')).toHaveText('601-998-DM · gr. 00003 · Par standards');

        await page.evaluate(() => desactiverModeDemo());
        await expect.poll(() => enDemo(page)).toBe(false);
        expect(await libelles(page), 'de retour hors de la démo').toEqual([[expect.any(String), SIGLE_A + ' · gr. 00001']]);
    });
});
