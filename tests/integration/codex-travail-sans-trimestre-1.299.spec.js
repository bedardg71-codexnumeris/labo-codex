import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// 1.299, lot B (25 déc. 2026) — LE TRAVAIL FAIT AVANT TOUT TRIMESTRE, À L'OUVERTURE ET À LA RÉUNION D'UN CODEX.
//
// Décisions de Grégoire (23 déc. 2026) : ouvrir un codex fait disparaître ce travail, et l'application le dit AVANT
// d'ouvrir ; réunir deux codex le garde, le verse dans le trimestre actif et le montre dans la fenêtre.
// Avant ce lot (audit d'intégrité du 24 déc., constat 1) : après « Fusionner », une intervention saisie sans trimestre
// disparaissait au rechargement suivant quand le trimestre du codex en portait déjà une, alors que la fenêtre disait
// « Rien n'est effacé : ce qui n'est qu'ici est gardé. ». Après une ouverture, elle entrait dans le trimestre du codex
// ouvert, ou disparaissait sans message.
//
// CE QUE CE BANC JUGE, par les vrais gestes (menu Codex › « Fusionner avec un codex… » ; `Codex.ouvrirFichier`, le
// chemin de la case « Ouvrir une configuration partagée ») et un codex « de l'autre appareil » écrit par le vrai `Codex.generer`.
// Le travail d'ici est écrit par `db.modifier(cle(...))` : sans trimestre, `cle()` rend la clé nue (témoin du banc).
// CE QU'IL NE JUGE PAS : la saisie écran par écran sans trimestre ; les productions et leurs fichiers ; Safari.
// Break-test (25 déc. 2026) : `_ecrireLeTravailVerse` neutralisée et l'ancienne règle des résidus remise, le premier
// essai rougit (INT_ICI n'est plus nulle part) ; le retrait des clés nues à l'ouverture neutralisé, le second rougit.
// Données fictives.

const T = 'h2031';
const AUTRE = {
    trimestres: [{ id: T, nom: 'Hiver 2031', session: 'H', annee: '2031', dateCreation: '2031-01-05', actif: true }],
    trimestreActif: T,
    [T + '_interventions']: [{ id: 'INT_AUTRE', titre: 'Intervention fictive du codex', date: '2031-01-12' }],
    [T + '_grillesTemplates']: [{ id: 'G_AUTRE', nom: 'Grille fictive du codex', criteres: [] }]
};

async function demarrer(page) {
    page.setDefaultTimeout(15000);
    await page.goto(indexHtml); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.auDbPret === 'function' && !!window.Codex && !!window.CodexFusionFenetre);
    await page.evaluate(() => new Promise((r) => window.auDbPret(r)));
}

async function recharger(page) {
    await page.evaluate(() => db.flush());
    await page.reload(); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.evaluate(() => new Promise((r) => window.auDbPret(r)));
}

/** Le codex de l'autre appareil, par le vrai `Codex.generer`, dans un contexte à part. */
async function fabriquerLAutreCodex(browser, chemin, enPlus) {
    const contexte = await browser.newContext();
    const page = await contexte.newPage();
    await demarrer(page);
    const b64 = await page.evaluate(async (donnees) => {
        Object.keys(donnees).forEach((k) => db.setSync(k, donnees[k]));
        await db.flush();
        window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
        const rendu = await Codex.generer({ nom: 'Codex de l\'autre appareil' });
        const o = new Uint8Array(await rendu.blob.arrayBuffer());
        let binaire = '';
        for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
        return btoa(binaire);
    }, Object.assign({}, AUTRE, enPlus || {}));
    fs.writeFileSync(chemin, Buffer.from(b64, 'base64'));
    await contexte.close();
}

/** Le travail d'ici, fait sans trimestre : une grille et une intervention, écrites là où `cle()` les range. */
async function travaillerSansTrimestre(page) {
    expect(await page.evaluate(() => [cle('grillesTemplates'), cle('interventions')]), 'témoin : sans trimestre, la clé est nue')
        .toEqual(['grillesTemplates', 'interventions']);
    await page.evaluate(async () => {
        await db.modifier(cle('grillesTemplates'), (l) => (l || []).concat([{ id: 'G_ICI', nom: 'Grille fictive d\'ici', criteres: [] }]), []);
        await db.modifier(cle('interventions'), (l) => (l || []).concat([{ id: 'INT_ICI', titre: 'Intervention fictive d\'ici', date: '2031-01-10' }]), []);
        await db.flush();
    });
}

const ids = (page, c) => page.evaluate(async (k) => { const v = await db.get(k, null); return v === null ? null : v.map((x) => x.id).sort(); }, c);
const dialogue = (page) => page.locator('#overlay-ui-dialogue');

test.describe('1.299, lot B — le travail fait avant tout trimestre', () => {
    test('réunir deux codex : il est montré dans la fenêtre, entre dans le trimestre actif et tient au rechargement', async ({ page, browser }) => {
        test.setTimeout(180000);
        const fichier = test.info().outputPath('codex-de-l-autre-appareil.zip');
        await fabriquerLAutreCodex(browser, fichier);
        await demarrer(page);
        await travaillerSansTrimestre(page);
        await page.evaluate(async () => {
            db.setSync('_codex_etat', { actif: true, nom: 'Codex d\'ici', derniereSauvegarde: new Date().toISOString(), modificationsDepuis: null, manifeste: null, temoinFiable: true });
            await db.flush();
        });
        await recharger(page);
        expect(await ids(page, 'interventions'), 'témoin : sans trimestre, le rechargement laisse le travail sous sa clé nue').toEqual(['INT_ICI']);

        await page.locator('#btn-codex').click();
        const item = page.locator('#codex-menu-fusionner');
        await expect(item).toBeVisible();
        const [choix] = await Promise.all([page.waitForEvent('filechooser'), item.click()]);
        await choix.setFiles(fichier);
        const fenetre = page.locator('#fusion-codex-fenetre');
        await expect(fenetre.locator('.fusion2-fenetre')).toBeVisible({ timeout: 30000 });
        const fin = fenetre.locator('.fusion2-resume-fin');
        await expect(fin).toContainText('Rien n\'est effacé : ce qui n\'est qu\'ici est gardé.');
        await expect(fin).toContainText('Ce que tu as fait ici avant d\'avoir un trimestre (1 grille et 1 intervention) entrera dans Hiver 2031.');
        if (process.env.CAPTURES_LOT_B) { await page.mouse.move(640, 800); await page.screenshot({ path: path.join(process.env.CAPTURES_LOT_B, 'reunir-fenetre-1280.png') }); }

        // Les rangées « différent des deux côtés » ne sont pas l'objet du banc : tout garder d'ici, puis fusionner.
        const garderIci = fenetre.getByRole('button', { name: 'Tout garder d\'ici' });
        if (await garderIci.count() && await fenetre.locator('[data-fusion="fusionner"]').isDisabled()) await garderIci.click();
        await fenetre.locator('[data-fusion="fusionner"]').click();
        await expect(dialogue(page)).toContainText('Fusion terminée.', { timeout: 60000 });
        await expect(dialogue(page)).toContainText('Ce que tu avais fait ici avant d\'avoir un trimestre (1 grille et 1 intervention) est maintenant dans Hiver 2031.');
        if (process.env.CAPTURES_LOT_B) await page.screenshot({ path: path.join(process.env.CAPTURES_LOT_B, 'reunir-bilan-1280.png') });
        await dialogue(page).getByRole('button', { name: 'Fermer', exact: true }).click();

        const attendu = async () => {
            expect(await ids(page, T + '_interventions')).toEqual(['INT_AUTRE', 'INT_ICI']);
            expect(await ids(page, T + '_grillesTemplates')).toEqual(expect.arrayContaining(['G_AUTRE', 'G_ICI']));
            expect(await ids(page, 'interventions') || [], 'plus rien sous la clé nue').toEqual([]);
            expect(await ids(page, 'grillesTemplates') || []).toEqual([]);
        };
        await attendu();
        await recharger(page);
        await attendu();
    });

    // Audit d'intégrité, 25 déc. 2026 (rejeu sur la PR 280) : les fiches d'élèves n'ont pas d'`id`. Un élève ajouté sans
    // trimestre devenait la rangée « groupeEtudiants : 1 élément ici, 24 dans l'autre codex » : « Tout prendre de l'autre
    // codex » le faisait disparaître, « Tout garder d'ici » refusait les élèves de l'autre codex.
    // Break-test : la branche `surLAutre` retirée, cet essai rougit (la rangée revient, ou l'élève d'ici n'est plus là).
    test('réunir deux codex : un élève ajouté avant tout trimestre rejoint ceux de l\'autre codex, quel que soit le choix des rangées', async ({ page, browser }) => {
        test.setTimeout(180000);
        // Un chemin sans accent : le dossier de sortie reprend le titre de l'essai, et Chromium rend alors un fichier nul.
        const fichier = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lot-b-eleves-')), 'codex-de-l-autre-appareil.zip');
        // Deux fiches sans `id` (formulaire) et une avec (née de la démo) : le DA reste l'identité.
        const eleves = [1, 2, 3].map((n) => Object.assign({ da: '900000' + n, nom: 'Essai', prenom: 'Élève ' + n, groupe: '00001' }, n === 3 ? { id: 'ELEVE_3' } : {}));
        await fabriquerLAutreCodex(browser, fichier, { [T + '_groupeEtudiants']: eleves });
        await demarrer(page);
        expect(await page.evaluate(() => cle('groupeEtudiants')), 'témoin : sans trimestre, la clé est nue').toBe('groupeEtudiants');
        await page.evaluate(async () => {
            await db.modifier(cle('groupeEtudiants'), (l) => (l || []).concat([{ da: '9000009', nom: 'Fictif', prenom: 'Alix', groupe: '00001' }]), []);
            db.setSync('_codex_etat', { actif: true, nom: 'Codex d\'ici', derniereSauvegarde: new Date().toISOString(), modificationsDepuis: null, manifeste: null, temoinFiable: true });
            await db.flush();
        });
        await recharger(page);

        await page.locator('#btn-codex').click();
        const item = page.locator('#codex-menu-fusionner');
        const [choix] = await Promise.all([page.waitForEvent('filechooser'), item.click()]);
        await choix.setFiles(fichier);
        const fenetre = page.locator('#fusion-codex-fenetre');
        await expect(fenetre.locator('.fusion2-fenetre')).toBeVisible({ timeout: 30000 });
        await expect(fenetre.locator('.fusion2-resume-fin')).toContainText('Ce que tu as fait ici avant d\'avoir un trimestre (1 élève) entrera dans Hiver 2031.');
        await expect(fenetre, 'les élèves ne sont pas une rangée à trancher').not.toContainText('groupeEtudiants');
        // Le choix le plus dur pour le travail d'ici : tout prendre de l'autre codex.
        const prendre = fenetre.getByRole('button', { name: 'Tout prendre de l\'autre codex' });
        if (await prendre.count() && await fenetre.locator('[data-fusion="fusionner"]').isDisabled()) await prendre.click();
        await fenetre.locator('[data-fusion="fusionner"]').click();
        await expect(dialogue(page)).toContainText('Fusion terminée.', { timeout: 60000 });
        await dialogue(page).getByRole('button', { name: 'Fermer', exact: true }).click();

        const das = () => page.evaluate(async (k) => ((await db.get(k, null)) || []).map((e) => e.da).sort(), T + '_groupeEtudiants');
        expect(await das()).toEqual(['9000001', '9000002', '9000003', '9000009']);
        await recharger(page);
        expect(await das(), 'tient au rechargement').toEqual(['9000001', '9000002', '9000003', '9000009']);
        expect(await page.evaluate(() => db.get('groupeEtudiants', null)) || [], 'plus rien sous la clé nue').toEqual([]);
    });

    test('ouvrir un codex : l\'écran le dit avant ; annuler ne touche à rien ; ouvrir l\'efface sans le verser dans le trimestre du codex', async ({ page, browser }) => {
        test.setTimeout(180000);
        const fichier = test.info().outputPath('codex-de-l-autre-appareil.zip');
        await fabriquerLAutreCodex(browser, fichier);
        await demarrer(page);
        await travaillerSansTrimestre(page);
        const b64 = fs.readFileSync(fichier).toString('base64');
        const ouvrir = () => page.evaluate((b64) => {
            const o = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
            window.__ouverture = Codex.ouvrirFichier(new File([o], 'codex-de-l-autre-appareil.zip', { type: 'application/zip' }));
        }, b64);

        await ouvrir();
        await expect(dialogue(page)).toContainText('Tu as du travail fait ici avant d\'avoir un trimestre : 1 grille et 1 intervention.', { timeout: 30000 });
        await expect(dialogue(page)).toContainText('Ouvrir ce codex remplace ton espace : ce travail disparaîtra.');
        if (process.env.CAPTURES_LOT_B) await page.screenshot({ path: path.join(process.env.CAPTURES_LOT_B, 'ouvrir-avis-1280.png') });
        await dialogue(page).getByRole('button', { name: 'Annuler', exact: true }).click();
        await page.evaluate(() => window.__ouverture);
        expect(await ids(page, 'interventions'), 'annulé : le travail est là').toEqual(['INT_ICI']);
        expect(await ids(page, 'grillesTemplates')).toEqual(['G_ICI']);
        expect(await page.evaluate(() => db.get('trimestres', null)), 'annulé : rien du codex n\'est écrit').toBeNull();

        await ouvrir();
        await dialogue(page).getByRole('button', { name: 'Ouvrir quand même', exact: true }).click();
        const boutonRecharger = dialogue(page).getByRole('button', { name: 'Recharger', exact: true });
        await expect(boutonRecharger).toBeVisible({ timeout: 60000 });
        expect(await ids(page, 'interventions') || [], 'effacé à l\'ouverture, avant le rechargement (le codex porte sa propre liste, vide)').toEqual([]);
        expect(await ids(page, 'grillesTemplates') || []).toEqual([]);
        await Promise.all([page.waitForEvent('load'), boutonRecharger.click()]);
        await page.waitForFunction(() => window.demarrageTermine === true);
        await page.evaluate(() => new Promise((r) => window.auDbPret(r)));
        expect(await ids(page, T + '_interventions'), 'le trimestre du codex ne reçoit pas le travail d\'ici').toEqual(['INT_AUTRE']);
        expect(await ids(page, T + '_grillesTemplates')).not.toContain('G_ICI');
        expect(await ids(page, 'interventions') || []).toEqual([]);
        expect(await ids(page, 'grillesTemplates') || []).toEqual([]);
    });
});
