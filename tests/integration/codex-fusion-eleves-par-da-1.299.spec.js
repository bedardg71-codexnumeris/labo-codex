import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// 1.299, lot B bis (25 déc. 2026) — « FUSIONNER AVEC UN CODEX » : DEUX LISTES D'ÉLÈVES SE RÉUNISSENT PAR DA.
//
// Décision de Grégoire (25 déc. 2026) : « Mélanger par DA, comme le reste ». Un élève présent d'un seul côté entre sans
// question ; un même élève dont la fiche diffère est une rangée à son nom.
// Avant : la liste entière était une rangée « groupeEtudiants », N éléments ici contre M dans l'autre codex.
//
// CE QUE CE BANC JUGE, par le vrai geste (menu Codex › « Fusionner avec un codex… », la vraie fenêtre) et un codex de
// l'autre appareil écrit par le vrai `Codex.generer`. L'espace d'ici est posé par écriture directe (trimestre, élèves,
// codex dit actif). CE QU'IL NE JUGE PAS : la saisie des élèves par l'écran, Safari.
// Break-test (25 déc. 2026) : la branche `_estListeDEleves` de `_analyserFusion` retirée, l'essai rougit (la rangée en
// bloc revient). Données fictives.

const T = 'h2031';
const TRIMESTRES = [{ id: T, nom: 'Hiver 2031', session: 'H', annee: '2031', dateCreation: '2031-01-05', actif: true }];
const e = (da, prenom, plus) => Object.assign({ da, nom: 'Fictif', prenom, groupe: '00001', programme: '' }, plus || {});
const ICI = { trimestres: TRIMESTRES, trimestreActif: T,
    [T + '_groupeEtudiants']: [e('9000001', 'Alix'), e('9000002', 'Bao', { programme: '300.A0' }), e('9000009', 'Inès')] };
// Camille porte un `id` en plus du DA (fiche née de la démo) : le DA reste l'identité.
const AUTRE = { trimestres: TRIMESTRES, trimestreActif: T,
    [T + '_groupeEtudiants']: [e('9000001', 'Alix'), e('9000002', 'Bao', { programme: '500.A1' }), e('9000003', 'Camille', { id: 'ELEVE_3' })] };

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

async function fabriquerLAutreCodex(browser, chemin) {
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
    }, AUTRE);
    fs.writeFileSync(chemin, Buffer.from(b64, 'base64'));
    await contexte.close();
}

const eleves = (page) => page.evaluate(async (k) => ((await db.get(k, null)) || []).map((x) => x.da + ':' + x.programme), T + '_groupeEtudiants');

for (const cas of [
    { nom: 'Bao gardé tel qu\'ici', cote: 'local', bao: '9000002:300.A0' },
    { nom: 'Bao pris de l\'autre codex', cote: 'externe', bao: '9000002:500.A1' }
]) {
    test('fusionner : les élèves se réunissent par DA, une rangée pour l\'élève qui diffère (' + cas.nom + ')', async ({ page, browser }) => {
        test.setTimeout(180000);
        // Un chemin sans accent : Chromium rend un fichier nul quand le dossier de sortie reprend un titre accentué.
        const fichier = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lot-b-bis-')), 'codex-de-l-autre-appareil.zip');
        await fabriquerLAutreCodex(browser, fichier);
        await demarrer(page);
        await page.evaluate(async (donnees) => {
            Object.keys(donnees).forEach((k) => db.setSync(k, donnees[k]));
            db.setSync('_codex_etat', { actif: true, nom: 'Codex d\'ici', derniereSauvegarde: new Date().toISOString(), modificationsDepuis: null, manifeste: null, temoinFiable: true });
            await db.flush();
        }, ICI);
        await recharger(page);
        expect((await eleves(page)).length, 'témoin : trois élèves ici avant la fusion').toBe(3);

        await page.locator('#btn-codex').click();
        const item = page.locator('#codex-menu-fusionner');
        const [choix] = await Promise.all([page.waitForEvent('filechooser'), item.click()]);
        await choix.setFiles(fichier);
        const fenetre = page.locator('#fusion-codex-fenetre');
        await expect(fenetre.locator('.fusion2-fenetre')).toBeVisible({ timeout: 30000 });
        await expect(fenetre, 'aucun nom technique pour les élèves').not.toContainText('groupeEtudiants');
        await expect(fenetre).toContainText('1 élève');
        const rangee = fenetre.locator('.fusion2-rangee', { hasText: 'Élève : Bao Fictif' });
        await expect(rangee).toHaveCount(1);
        await expect(rangee).toContainText('La fiche d\'ici');
        await expect(rangee).toContainText('La fiche de l\'autre codex');
        await expect(rangee).toContainText('Diffère par : programme');
        await expect(fenetre.locator('.fusion2-rangee', { hasText: 'Élève : ' }), 'Alix (identique), Camille et Inès (d\'un seul côté) ne sont pas des rangées').toHaveCount(1);
        if (process.env.CAPTURES_LOT_B) await page.screenshot({ path: path.join(process.env.CAPTURES_LOT_B, 'fusion-eleves-' + cas.cote + '-1280.png') });

        // Les autres rangées ne sont pas l'objet du banc : tout garder d'ici, puis le choix du cas pour Bao.
        const garderIci = fenetre.getByRole('button', { name: 'Tout garder d\'ici' });
        if (await garderIci.count()) await garderIci.click();
        await rangee.locator('[data-fusion="garder"][data-cote="' + cas.cote + '"]').click();
        await fenetre.locator('[data-fusion="fusionner"]').click();
        const dialogue = page.locator('#overlay-ui-dialogue');
        await expect(dialogue).toContainText('Fusion terminée.', { timeout: 60000 });
        await expect(dialogue).not.toContainText('groupeEtudiants');
        await dialogue.getByRole('button', { name: 'Fermer', exact: true }).click();

        const attendu = ['9000001:', cas.bao, '9000009:', '9000003:'];
        expect(await eleves(page)).toEqual(attendu);
        await recharger(page);
        expect(await eleves(page), 'tient au rechargement').toEqual(attendu);
    });
}
