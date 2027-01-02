import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// Audit des fichiers reçus (1er janv. 2027), constat 1 — UN CODEX NE REMPLACE PLUS LE TRAVAIL D'ICI SANS LE DEMANDER.
//
// Avant : le codex d'une autre personne, choisi dans Réglages › Données › « Ouvrir une configuration partagée » (la case
// dit « Un codex s'ouvre aussi ici »), remplaçait tout l'espace sans une question ; la première fenêtre était
// « Recharger », après l'écriture.
//
// CE QUE CE BANC JUGE, par la vraie case (`ouvrirModalImport`, le champ `#fichierImport`) et un codex « reçu » écrit par
// le vrai `Codex.generer` : la fenêtre vient AVANT toute écriture et nomme ce qui part ; « Annuler » ne touche à rien ;
// « Remplacer » ouvre ; rouvrir son propre codex à jour ne pose aucune question.
// CE QU'IL NE JUGE PAS : le menu Codex › « Ouvrir un codex… » (même fonction, `chargerCodex`, lue au code) ; Safari, iPad.
// Break-test (2 janv. 2027) : l'appel à `_demanderAvantDeRemplacer` retiré de `chargerCodex`, le premier essai rougit
// (aucune fenêtre « Ouvrir ce codex » : le trimestre d'ici est déjà parti).
// Données fictives.

const ICI = 'h2031';
const RECU = 'a2032';

async function demarrer(page) {
    page.setDefaultTimeout(15000);
    await page.goto(indexHtml); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.auDbPret === 'function' && !!window.Codex);
    await page.evaluate(() => new Promise((r) => window.auDbPret(r)));
}

async function recharger(page) {
    await page.evaluate(() => db.flush());
    await page.reload(); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.evaluate(() => new Promise((r) => window.auDbPret(r)));
}

/** Un codex par le vrai `Codex.generer`, dans un contexte à part : un seul trimestre, une intervention. */
async function fabriquerUnCodex(browser, chemin, tid, nom) {
    const contexte = await browser.newContext();
    const page = await contexte.newPage();
    await demarrer(page);
    const b64 = await page.evaluate(async (d) => {
        db.setSync('trimestres', [{ id: d.tid, nom: d.nom, session: d.tid[0].toUpperCase(), annee: d.tid.slice(1), dateCreation: '2031-01-05', actif: true }]);
        db.setSync('trimestreActif', d.tid);
        db.setSync(d.tid + '_interventions', [{ id: 'INT_RECUE', titre: 'Intervention fictive du codex reçu', date: '2031-01-12' }]);
        await db.flush();
        window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
        const rendu = await Codex.generer({ nom: 'Codex reçu' });
        const o = new Uint8Array(await rendu.blob.arrayBuffer());
        let binaire = '';
        for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
        return btoa(binaire);
    }, { tid, nom });
    fs.writeFileSync(chemin, Buffer.from(b64, 'base64'));
    await contexte.close();
}

/** Le travail d'ici : un trimestre réel, une intervention, et un codex d'ici à jour ou non. */
async function travaillerIci(page, modificationsDepuis) {
    await page.evaluate(async (d) => {
        db.setSync('trimestres', [{ id: d.tid, nom: 'Hiver 2031', session: 'H', annee: '2031', dateCreation: '2031-01-05', actif: true }]);
        db.setSync('trimestreActif', d.tid);
        db.setSync(d.tid + '_interventions', [{ id: 'INT_ICI', titre: 'Intervention fictive d\'ici', date: '2031-01-10' }]);
        db.setSync('_codex_etat', { actif: true, nom: 'Codex d\'ici', derniereSauvegarde: '2031-01-09T10:00:00.000Z', modificationsDepuis: d.depuis, manifeste: null, temoinFiable: true });
        await db.flush();
    }, { tid: ICI, depuis: modificationsDepuis });
    await recharger(page);
}

/** Le fichier passe par la vraie case « Ouvrir une configuration partagée ». */
async function choisirParLaCase(page, fichier) {
    await page.evaluate(() => window.ouvrirModalImport());
    await page.setInputFiles('#fichierImport', fichier);
}

const ids = (page, c) => page.evaluate(async (k) => { const v = await db.get(k, null); return v === null ? null : v.map((x) => x.id).sort(); }, c);
const trimestres = (page) => page.evaluate(async () => ((await db.get('trimestres', [])) || []).map((t) => t.id));
const dialogue = (page) => page.locator('#overlay-ui-dialogue');
// Un chemin sans accent : Chromium rend un fichier nul quand le dossier de sortie reprend un titre accentué.
const dossier = () => fs.mkdtempSync(path.join(os.tmpdir(), 'question-avant-de-remplacer-'));

test.describe('un codex ne remplace plus le travail d\'ici sans le demander', () => {
    test('le codex d\'une autre personne, par la case : la question vient avant ; annuler ne touche à rien ; remplacer ouvre', async ({ page, browser }) => {
        test.setTimeout(180000);
        const fichier = path.join(dossier(), 'codex-recu.zip');
        await fabriquerUnCodex(browser, fichier, RECU, 'Automne 2032');
        await demarrer(page);
        await travaillerIci(page, '2031-01-12T10:00:00.000Z');

        await choisirParLaCase(page, fichier);
        await expect(dialogue(page)).toContainText('Ouvrir ce codex met son contenu à la place de tout ce qui est ici.', { timeout: 30000 });
        await expect(dialogue(page)).toContainText('Fichier : « codex-recu.zip ».');
        await expect(dialogue(page)).toContainText('Hiver 2031 est ici, mais pas dans ce codex : il disparaîtra.');
        await expect(dialogue(page)).toContainText('Tes derniers changements ne sont pas encore dans ton codex « Codex d\'ici » : ils disparaîtront.');
        expect(await ids(page, ICI + '_interventions'), 'la fenêtre est là et rien n\'est encore écrit').toEqual(['INT_ICI']);
        expect(await trimestres(page)).toEqual([ICI]);
        if (process.env.CAPTURES_QUESTION) await page.screenshot({ path: path.join(process.env.CAPTURES_QUESTION, 'question-1280.png') });

        await dialogue(page).getByRole('button', { name: 'Annuler', exact: true }).click();
        await expect(dialogue(page).getByRole('button', { name: 'Remplacer', exact: true })).toHaveCount(0);
        await expect(page.getByText('Import annulé : ton espace de travail n\'a pas été modifié.').first(), 'l\'ouverture est finie, et le dit').toBeVisible();
        expect(await ids(page, ICI + '_interventions'), 'annulé : le travail est là').toEqual(['INT_ICI']);
        expect(await trimestres(page), 'annulé : rien du codex n\'est écrit').toEqual([ICI]);
        expect(await ids(page, RECU + '_interventions')).toBeNull();
        expect(await page.evaluate(() => Codex.etat().nom), 'annulé : le codex d\'ici reste le codex actif').toBe('Codex d\'ici');
        await recharger(page);
        expect(await ids(page, ICI + '_interventions'), 'annulé : le travail tient au rechargement').toEqual(['INT_ICI']);

        await choisirParLaCase(page, fichier);
        await dialogue(page).getByRole('button', { name: 'Remplacer', exact: true }).click();
        const boutonRecharger = dialogue(page).getByRole('button', { name: 'Recharger', exact: true });
        await expect(boutonRecharger).toBeVisible({ timeout: 60000 });
        expect(await trimestres(page), 'accepté : le codex reçu est ouvert').toEqual([RECU]);
        expect(await ids(page, RECU + '_interventions')).toEqual(['INT_RECUE']);
    });

    test('rouvrir son propre codex à jour : aucune question', async ({ page, browser }) => {
        test.setTimeout(180000);
        const fichier = path.join(dossier(), 'mon-codex.zip');
        await fabriquerUnCodex(browser, fichier, ICI, 'Hiver 2031');
        await demarrer(page);
        await travaillerIci(page, null);

        await choisirParLaCase(page, fichier);
        const boutonRecharger = dialogue(page).getByRole('button', { name: 'Recharger', exact: true });
        await expect(boutonRecharger).toBeVisible({ timeout: 60000 });
        await expect(dialogue(page)).not.toContainText('met son contenu à la place de tout ce qui est ici');
        expect(await ids(page, ICI + '_interventions'), 'ouvert sans question : les données du fichier sont là').toEqual(['INT_RECUE']);
    });
});
