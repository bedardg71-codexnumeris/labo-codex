import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #1395 (28 déc. 2026, lot B de janvier) — « FUSIONNER AVEC UN CODEX » : LES PRÉSENCES SE RÉUNISSENT FICHE PAR FICHE.
//
// Décision de Grégoire (28 déc. 2026) : réunir, et montrer chaque séance en désaccord pour qu'il choisisse.
// Avant : la liste entière des présences était une rangée, à prendre en bloc d'un côté ou de l'autre ; les séances
// verrouillées aussi.
//
// CE QUE CE BANC JUGE, par le vrai geste (menu Codex › « Fusionner avec un codex… », la vraie fenêtre) et un codex de
// l'autre appareil écrit par le vrai `Codex.generer` : une séance saisie seulement là-bas vient ; la séance en désaccord
// est UNE rangée à sa date ; la compensation d'une absence vient à côté de la présence, sans la remplacer ; l'élève
// absent d'ici vient avec ses présences ; une séance verrouillée d'un côté le reste ; le recalcul de l'assiduité est
// lancé APRÈS l'écriture, sur la liste réunie ; une deuxième réunion n'apporte plus aucune présence.
// CE QU'IL NE JUGE PAS : la saisie des présences par l'écran, la valeur de l'assiduité elle-même (ses bancs la
// tiennent), Safari. L'espace d'ici est posé par écriture directe.
// Break-test (28 déc. 2026) : la branche `_estListeDePresences` de `_comparerLesListes` retirée, l'essai rougit (la
// rangée en bloc revient). Données fictives.

const T = 'h2031';
const K = T + '_presences';
const V = T + '_datesVerrouillees_gc_GC1';
const TRIMESTRES = [{ id: T, nom: 'Hiver 2031', session: 'H', annee: '2031', dateCreation: '2031-01-05', actif: true }];
const e = (da, prenom) => ({ da, nom: 'Fictif', prenom, groupe: '00001', programme: '' });
const p = (da, date, periodes, plus) => Object.assign({ date, da, periodesPresentes: periodes, facultatif: false, notes: '', coursId: 'GC1' }, plus || {});
const ICI = { trimestres: TRIMESTRES, trimestreActif: T,
    [T + '_groupeEtudiants']: [e('9000001', 'Alix'), e('9000002', 'Bao'), e('9000003', 'Camille')],
    [K]: [p('9000001', '2031-01-10', 2), p('9000002', '2031-01-10', 2),
        p('9000001', '2031-01-12', 2), p('9000002', '2031-01-12', 0), p('9000003', '2031-01-12', 2)],
    [V]: ['2031-01-10'] };
const AUTRE = { trimestres: TRIMESTRES, trimestreActif: T,
    [T + '_groupeEtudiants']: [e('9000001', 'Alix'), e('9000002', 'Bao'), e('9000003', 'Camille'), e('9000004', 'Dao')],
    [K]: [p('9000001', '2031-01-10', 2), p('9000002', '2031-01-10', 2),
        p('9000001', '2031-01-12', 2), p('9000002', '2031-01-12', 2), p('9000003', '2031-01-12', 1),
        p('9000002', '2031-01-12', 2, { facultatif: true, interventionId: 'INT_1' }),
        p('9000001', '2031-01-14', 2), p('9000002', '2031-01-14', 0), p('9000004', '2031-01-14', 2)],
    [V]: ['2031-01-12'] };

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

const presences = (page) => page.evaluate(async (k) => ((await db.get(k, null)) || [])
    .map((x) => x.da.slice(-1) + '@' + x.date.slice(-2) + '=' + x.periodesPresentes + (x.interventionId ? 'c' : '')).sort(), K);
const verrous = (page) => page.evaluate(async (k) => ((await db.get(k, null)) || []).slice().sort(), V);

async function ouvrirLaFusion(page, fichier) {
    await page.locator('#btn-codex').click();
    const [choix] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#codex-menu-fusionner').click()]);
    await choix.setFiles(fichier);
}

for (const cas of [
    { nom: 'la séance du 12 gardée telle qu\'ici', cote: 'local', bao: '2@12=0', camille: '3@12=2' },
    { nom: 'la séance du 12 prise de l\'autre codex', cote: 'externe', bao: '2@12=2', camille: '3@12=1' }
]) {
    test('fusionner : les présences se réunissent, une rangée pour la séance en désaccord (' + cas.nom + ')', async ({ page, browser }) => {
        test.setTimeout(240000);
        // Un chemin sans accent : Chromium rend un fichier nul quand le dossier de sortie reprend un titre accentué.
        const fichier = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'presences-1395-')), 'codex-de-l-autre-appareil.zip');
        await fabriquerLAutreCodex(browser, fichier);
        await demarrer(page);
        await page.evaluate(async (donnees) => {
            Object.keys(donnees).forEach((k) => db.setSync(k, donnees[k]));
            db.setSync('_codex_etat', { actif: true, nom: 'Codex d\'ici', derniereSauvegarde: new Date().toISOString(), modificationsDepuis: null, manifeste: null, temoinFiable: true });
            await db.flush();
        }, ICI);
        await recharger(page);
        expect((await presences(page)).length, 'témoin : cinq présences ici avant la fusion').toBe(5);

        await ouvrirLaFusion(page, fichier);
        const fenetre = page.locator('#fusion-codex-fenetre');
        await expect(fenetre.locator('.fusion2-fenetre')).toBeVisible({ timeout: 30000 });
        await expect(fenetre, 'aucun nom technique').not.toContainText(/presences|datesVerrouillees/);
        await expect(fenetre, 'la séance du 14 (trois fiches) et la compensation').toContainText('4 présences');
        await expect(fenetre).toContainText('1 séance verrouillée');
        const rangee = fenetre.locator('.fusion2-rangee', { hasText: 'Présences du 12 janvier 2031' });
        await expect(rangee).toHaveCount(1);
        await expect(rangee).toContainText('2 élèves n\'ont pas la même saisie des deux côtés.');
        await expect(rangee).toContainText('La saisie d\'ici');
        await expect(rangee).toContainText('Bao Fictif : 0 période ; Camille Fictif : 2 périodes');
        await expect(rangee).toContainText('La saisie de l\'autre codex');
        await expect(rangee).toContainText('Bao Fictif : 2 périodes ; Camille Fictif : 1 période');
        await expect(fenetre.locator('.fusion2-rangee', { hasText: 'Présences du' }), 'le 10 (pareil) et le 14 (d\'un seul côté) ne sont pas des rangées').toHaveCount(1);
        if (process.env.CAPTURES_1395) await page.screenshot({ path: path.join(process.env.CAPTURES_1395, 'fusion-presences-' + cas.cote + '.png') });

        // Le recalcul de l'assiduité : ce qu'il trouve en base au moment où la fusion le lance.
        await page.evaluate((k) => {
            const vrai = window.calculerEtSauvegarderIndicesAssiduite;
            window.__presencesAuRecalcul = [];
            window.calculerEtSauvegarderIndicesAssiduite = function() {
                window.__presencesAuRecalcul.push((db.getSync(k, []) || []).length);
                return typeof vrai === 'function' ? vrai.apply(this, arguments) : undefined;
            };
        }, K);

        const garderIci = fenetre.getByRole('button', { name: 'Tout garder d\'ici' });
        if (await garderIci.count()) await garderIci.click();
        await rangee.locator('[data-fusion="garder"][data-cote="' + cas.cote + '"]').click();
        await fenetre.locator('[data-fusion="fusionner"]').click();
        const dialogue = page.locator('#overlay-ui-dialogue');
        await expect(dialogue).toContainText('Fusion terminée.', { timeout: 60000 });
        await expect(dialogue).toContainText('4 présences');
        await expect(dialogue).not.toContainText(/presences|datesVerrouillees/);
        if (cas.cote === 'externe') await expect(dialogue).toContainText('1 séance de présences');
        await dialogue.getByRole('button', { name: 'Fermer', exact: true }).click();

        const attendu = ['1@10=2', '1@12=2', '1@14=2', '2@10=2', cas.bao, '2@12=2c', '2@14=0', cas.camille, '4@14=2'].sort();
        expect(await presences(page)).toEqual(attendu);
        expect(await verrous(page), 'une séance verrouillée d\'un côté le reste').toEqual(['2031-01-10', '2031-01-12']);
        const vus = await page.evaluate(() => window.__presencesAuRecalcul);
        expect(vus.length, 'le recalcul de l\'assiduité est lancé après la fusion').toBeGreaterThan(0);
        expect(vus[vus.length - 1], 'et il lit la liste réunie').toBe(9);
        await recharger(page);
        expect(await presences(page), 'tient au rechargement').toEqual(attendu);

        // Une deuxième réunion avec le même codex : plus aucune présence ne vient ; la séance tranchée pour l'autre
        // codex n'est plus en désaccord, celle gardée d'ici se montre encore (rien ne garde la trace d'un choix).
        await ouvrirLaFusion(page, fichier);
        await expect(page.locator('#fusion-codex-fenetre .fusion2-fenetre, #overlay-ui-dialogue').first()).toBeVisible({ timeout: 30000 });
        await expect(page.locator('#fusion-codex-fenetre')).not.toContainText(/\d+ présences?/);
        await expect(page.locator('#fusion-codex-fenetre .fusion2-rangee', { hasText: 'Présences du' })).toHaveCount(cas.cote === 'externe' ? 0 : 1);
        expect(await presences(page), 'rien n\'a bougé').toEqual(attendu);
    });
}
