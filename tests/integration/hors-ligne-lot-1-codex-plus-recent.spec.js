import { test, expect } from '@playwright/test';
import { repondreRemplacer, repondreRemplacerSiDemande } from './harness/question-avant-de-remplacer.js';
import JSZip from 'jszip';
import { attendreApplication } from './harness/attendre-application.js';
import { ouvrirEspaceVide, peuplerUnTrimestreReel, enDemo, releve, ecarts } from './harness/deux-temps-de-banc.js';

// =======================================================================
// HORS LIGNE, LOT 1, PARTIE A — LE CODEX PLUS RÉCENT QUE L'APPLICATION (21 DÉCEMBRE 2026)
// =======================================================================
// Consigne : `plans de travail/CONSIGNE-2026-12-20-hors-ligne-lot-1.md`. Rapport :
// `plans de travail/RAPPORT-2026-12-21-hors-ligne-lot-1.md`.
//
// Décisions de Grégoire (20 déc. 2026) : devant un codex fait par une version plus récente que celle qui
// l'ouvre, AVERTIR SANS REFUSER (un refus laisserait la personne sans ses données sur un appareil hors
// ligne) ; la comparaison se fait AU PATCH PRÈS.
//
// LE MATÉRIEL. Le codex A est écrit par le vrai `Codex.generer`, depuis un espace peuplé par les formulaires
// du Cadre. Les codex du banc sont ce fichier, où seul `appVersion` du manifeste est réécrit : le patch de la
// version qui tourne plus un (plus récent), moins un ou la mineure d'avant (plus ancien), retiré (absent).
//
// CE QUE CE BANC NE JUGE PAS : le sélecteur de fichiers de Chrome est remplacé par une fausse poignée ; la
// case de Réglages › Données reçoit un vrai fichier. Ce qu'une version ancienne fait d'une donnée qu'elle
// ne connaît pas n'est pas mesuré (hors du lot).

const SIGLE_A = '601-101-MQ';
const SIGLE_B = '601-102-MQ';
const TITRE = 'Ce codex vient d\'une version plus récente';

async function peuplerEtEcrireA(page) {
    await ouvrirEspaceVide(page);
    await peuplerUnTrimestreReel(page);
    const rendu = await page.evaluate(async () => {
        window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
        const codex = await Codex.generer({ nom: 'Codex A du banc' });
        const o = new Uint8Array(await codex.blob.arrayBuffer());
        let binaire = '';
        for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
        return { b64: btoa(binaire), coursId: db.getSync('cours', [])[0].id, version: window.VERSION_MAJEURE };
    });
    expect(rendu.version, 'témoin : la version qui tourne est lisible').toMatch(/^\d+\.\d+\.\d+$/);
    return { octets: Buffer.from(rendu.b64, 'base64'), coursId: rendu.coursId, version: rendu.version };
}

const patchSuivant = (v) => { const p = v.split('.').map(Number); p[2] += 1; return p.join('.'); };
const mineureDAvant = (v) => { const p = v.split('.').map(Number); return [p[0], p[1] - 1, 9].join('.'); };

/** Le codex A, où `appVersion` du manifeste est réécrit (`null` : retiré). `autreCours` : un cours d'une autre identité. */
async function deriver(a, appVersion, { autreCours = false } = {}) {
    const zip = await JSZip.loadAsync(a.octets);
    const manifeste = JSON.parse(await zip.file('codex-manifeste.json').async('string'));
    expect(manifeste.appVersion, 'témoin : le codex écrit par l\'app porte sa version').toBe(a.version);
    if (appVersion === null) delete manifeste.appVersion; else manifeste.appVersion = appVersion;
    zip.file('codex-manifeste.json', JSON.stringify(manifeste));
    if (autreCours) {
        const brut = await zip.file('donnees.json').async('string');
        zip.file('donnees.json', brut.split(a.coursId).join('COURS_B_DU_BANC').split(SIGLE_A).join(SIGLE_B));
    }
    return zip.generateAsync({ type: 'nodebuffer' });
}

async function ouvrirParLeMenu(page, octets, nom) {
    await page.evaluate(({ b64, nom }) => {
        const o = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const leFichier = new File([o], nom, { type: 'application/zip' });
        window.showOpenFilePicker = async () => [{ kind: 'file', name: nom, getFile: async () => leFichier }];
        window.__ouverture = Codex.actionOuvrir();
    }, { b64: octets.toString('base64'), nom });
}

async function ouvrirParLaCase(page, octets, nom) {
    await page.evaluate(() => { afficherSection('reglages'); afficherSousSection('reglages-donnees'); });
    await expect(page.locator('#reglages-donnees [data-action="ouvrirModalImport"]')).toBeVisible();
    await page.locator('#reglages-donnees [data-action="ouvrirModalImport"]').click();
    await expect(page.locator('#modalImport')).toBeVisible();
    await page.setInputFiles('#fichierImport', { name: nom, mimeType: 'application/zip', buffer: octets });
}

const bouton = (page, nom) => page.getByRole('button', { name: nom, exact: true });
const bande = (page) => page.locator('#bandeau-demo');
const question = (page) => page.getByText(TITRE, { exact: true });
const garde = (page) => page.getByText('Ce fichier ne parle pas des mêmes cours', { exact: true });
const ouvert = (page, nom) => page.getByText('Codex chargé depuis « ' + nom + ' »');
const lesNumeros = (page, duCodex, deLApp) =>
    page.getByText('Ce codex a été fait avec Luciole ' + duCodex + '. Tu utilises Luciole ' + deLApp + '.');

async function entrerDansLaDemo(page) {
    await page.evaluate(() => activerModeDemo());
    await expect.poll(() => enDemo(page)).toBe(true);
    await expect(bande(page)).toBeVisible();
}

async function releveStable(page) {
    let precedent = await releve(page);
    await expect.poll(async () => {
        const suivant = await releve(page);
        const stable = ecarts(precedent, suivant, () => true).length === 0;
        precedent = suivant;
        return stable;
    }, { intervals: [500], timeout: 20000, message: 'le relevé se stabilise' }).toBe(true);
    return precedent;
}

async function releveStableEnDemo(page) {
    await expect.poll(() => page.evaluate(() => db.getSync('demo_indicesPatternsRaI', null) !== null),
        { timeout: 20000, message: 'l\'indice des patterns de la démo est écrit' }).toBe(true);
    return releveStable(page);
}

async function finirEtRecharger(page) {
    await bouton(page, 'Annuler').click();
    await page.evaluate(() => window.__ouverture);
    await page.reload();
    await attendreApplication(page);
}

test.describe('hors ligne, lot 1 · ouvrir un codex plus récent que l\'application', () => {
    test('par le menu, pendant la démo : la fenêtre et ses deux numéros ; « Annuler » ne touche à rien ; « Ouvrir quand même » va au bout', async ({ page }) => {
        test.setTimeout(240000);
        page.setDefaultTimeout(20000);
        const a = await peuplerEtEcrireA(page);
        const recent = await deriver(a, patchSuivant(a.version));
        await entrerDansLaDemo(page);
        const avant = await releveStableEnDemo(page);

        await ouvrirParLeMenu(page, recent, 'codex-recent.zip');
        await expect(question(page)).toBeVisible({ timeout: 30000 });
        await expect(lesNumeros(page, patchSuivant(a.version), a.version)).toBeVisible();
        await expect(page.getByText('Mets Luciole à jour avant d\'ouvrir ce codex, si tu le peux.')).toBeVisible();
        await expect(bouton(page, 'Ouvrir quand même')).toBeVisible();
        await bouton(page, 'Annuler').click();
        await page.evaluate(() => window.__ouverture);
        await expect(page.getByText('Import annulé : ton espace de travail n\'a pas été modifié.')).toBeVisible();
        expect(await enDemo(page), 'la démo reste ouverte').toBe(true);
        await expect(bande(page)).toBeVisible();
        expect(ecarts(avant, await releve(page), () => true), 'aucune clé n\'a changé').toEqual([]);

        await ouvrirParLeMenu(page, recent, 'codex-recent.zip');
        await expect(question(page)).toBeVisible({ timeout: 30000 });
        await bouton(page, 'Ouvrir quand même').click();
        await repondreRemplacer(page);               // l'espace A n'est dans aucun codex : la question du remplacement suit
        await expect(ouvert(page, 'codex-recent.zip')).toBeVisible({ timeout: 60000 });
        expect(await page.evaluate(() => db.getSync('demo-actif', null)), 'la démo est quittée, comme à toute ouverture').toBeNull();
        await finirEtRecharger(page);
        expect(await page.evaluate(() => db.getSync('cours', []).map((c) => c.codeCours))).toEqual([SIGLE_A]);
    });

    test('par la case de Réglages › Données : la fenêtre paraît ; « Annuler » ne touche à rien', async ({ page }) => {
        test.setTimeout(240000);
        page.setDefaultTimeout(20000);
        const a = await peuplerEtEcrireA(page);
        const recent = await deriver(a, patchSuivant(a.version));
        const avant = await releveStable(page);

        await ouvrirParLaCase(page, recent, 'codex-recent.zip');
        await expect(question(page)).toBeVisible({ timeout: 30000 });
        await expect(lesNumeros(page, patchSuivant(a.version), a.version)).toBeVisible();
        await bouton(page, 'Annuler').click();
        await expect(question(page)).toBeHidden();
        expect(ecarts(avant, await releveStable(page), () => true), 'aucune clé n\'a changé').toEqual([]);
    });

    test('même version, version plus ancienne, version absente ou illisible : aucune fenêtre, l\'ouverture va au bout', async ({ page }) => {
        test.setTimeout(300000);
        page.setDefaultTimeout(20000);
        const a = await peuplerEtEcrireA(page);
        const fichiers = [
            ['codex-meme-version.zip', a.octets],
            ['codex-plus-ancien.zip', await deriver(a, mineureDAvant(a.version))],
            ['codex-sans-version.zip', await deriver(a, null)],
            ['codex-version-inconnue.zip', await deriver(a, 'inconnue')]
        ];
        for (const [nom, octets] of fichiers) {
            await ouvrirParLeMenu(page, octets, nom);
            await repondreRemplacerSiDemande(page, ouvert(page, nom));   // la question du remplacement, pas celle de version
            // Personne ne répond à la question de version : si elle paraissait, l'ouverture n'irait pas au bout.
            await expect(ouvert(page, nom), nom).toBeVisible({ timeout: 60000 });
            await expect(question(page), nom).toHaveCount(0);
            await finirEtRecharger(page);
        }
    });

    test('deux gardes à la fois : la version passe d\'abord, la garde des cours ensuite ; chacune garde son « Annuler »', async ({ page }) => {
        test.setTimeout(240000);
        page.setDefaultTimeout(20000);
        const a = await peuplerEtEcrireA(page);
        const recentEtAutre = await deriver(a, patchSuivant(a.version), { autreCours: true });
        const avant = await releveStable(page);

        await ouvrirParLeMenu(page, recentEtAutre, 'codex-b-recent.zip');
        await expect(question(page)).toBeVisible({ timeout: 30000 });
        await expect(garde(page), 'la garde des cours attend').toHaveCount(0);
        await bouton(page, 'Ouvrir quand même').click();
        await expect(garde(page)).toBeVisible({ timeout: 30000 });
        await expect(question(page)).toHaveCount(0);
        await bouton(page, 'Annuler').click();
        await page.evaluate(() => window.__ouverture);
        expect(ecarts(avant, await releveStable(page), () => true), 'aucune clé n\'a changé').toEqual([]);
    });
});

test.describe('hors ligne, lot 1 · fusionner avec un codex plus récent que l\'application', () => {
    const fenetreDeFusion = (page) => page.getByRole('dialog').filter({ hasText: 'Fusionner avec un codex' });

    async function lancerLaFusion(page, octets, nom) {
        const choix = page.waitForEvent('filechooser');
        await page.evaluate(() => { window.__fusion = Codex.actionFusionner(); });
        await (await choix).setFiles({ name: nom, mimeType: 'application/zip', buffer: octets });
    }

    test('la fenêtre paraît avec « Fusionner quand même » ; « Annuler » n\'écrit rien ; « quand même » mène à la fusion', async ({ page }) => {
        test.setTimeout(300000);
        page.setDefaultTimeout(20000);
        const a = await peuplerEtEcrireA(page);
        const recentEtAutre = await deriver(a, patchSuivant(a.version), { autreCours: true });
        // La fusion exige un codex actif : l'espace A ouvre son propre codex.
        await ouvrirParLeMenu(page, a.octets, 'codex-a.zip');
        await repondreRemplacer(page);               // l'espace A n'est encore dans aucun codex
        await expect(ouvert(page, 'codex-a.zip')).toBeVisible({ timeout: 60000 });
        await finirEtRecharger(page);
        const avant = await releveStable(page);

        await lancerLaFusion(page, recentEtAutre, 'codex-b-recent.zip');
        await expect(question(page)).toBeVisible({ timeout: 30000 });
        await expect(lesNumeros(page, patchSuivant(a.version), a.version)).toBeVisible();
        await expect(page.getByText('Mets Luciole à jour avant de fusionner ce codex, si tu le peux.')).toBeVisible();
        await expect(garde(page), 'la garde des cours attend').toHaveCount(0);
        await bouton(page, 'Annuler').click();
        await page.evaluate(() => window.__fusion);
        await expect(page.getByText('Fusion annulée')).toBeVisible();
        expect(ecarts(avant, await releveStable(page), () => true), 'rien n\'est écrit').toEqual([]);

        await lancerLaFusion(page, recentEtAutre, 'codex-b-recent.zip');
        await expect(question(page)).toBeVisible({ timeout: 30000 });
        await bouton(page, 'Fusionner quand même').click();
        await expect(garde(page), 'la garde des cours suit').toBeVisible({ timeout: 30000 });
        await bouton(page, 'Fusionner').click();
        await expect(fenetreDeFusion(page).getByText('Différent des deux côtés')).toBeVisible({ timeout: 30000 });
    });

    test('codex de même version : aucune question de version', async ({ page }) => {
        test.setTimeout(300000);
        page.setDefaultTimeout(20000);
        const a = await peuplerEtEcrireA(page);
        const autre = await deriver(a, a.version, { autreCours: true });
        await ouvrirParLeMenu(page, a.octets, 'codex-a.zip');
        await repondreRemplacer(page);               // l'espace A n'est encore dans aucun codex
        await expect(ouvert(page, 'codex-a.zip')).toBeVisible({ timeout: 60000 });
        await finirEtRecharger(page);

        await lancerLaFusion(page, autre, 'codex-b.zip');
        await expect(garde(page)).toBeVisible({ timeout: 30000 });
        await expect(question(page)).toHaveCount(0);
    });
});
