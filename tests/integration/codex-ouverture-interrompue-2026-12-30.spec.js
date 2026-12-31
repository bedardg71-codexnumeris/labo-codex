import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// L'OUVERTURE D'UN CODEX INTERROMPUE — 30 DÉCEMBRE 2026 (1.318, vérification C4)
// =======================================================================
// L'onglet se ferme pendant que le codex s'écrit : au retour, l'application le dit, une fois, et rouvrir le même codex rend tout.
// Une ouverture complète ne dit rien. Noms fictifs. La fermeture est jouée par un rechargement, l'écriture arrêtée à une clé choisie.

const indexHtml = 'file://' + path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), 'index.html');
const demarrer = async (page) => { await page.goto(indexHtml); await attendreApplication(page); };
const fenetre = (page) => page.getByRole('dialog').filter({ hasText: 'Ouverture du codex interrompue' });
const lire = (page) => page.evaluate(async () => { await db.flush(); return [await db.get('a2031_groupeEtudiants', null), await db.get('a2031_zzz', null), await db.get('a2030_groupeEtudiants', null), await db.get('_codex_ouvertureEnCours', null)]; });

const ouvrir = (page, octets, arret) => page.evaluate(async ({ octets, arret }) => {
    if (arret) {
        const ecrire = db.set.bind(db);
        db.set = (k, v) => (k === arret ? new Promise(() => { window.__arretee = true; }) : ecrire(k, v));
    }
    const fini = Codex.charger(new File([Uint8Array.from(octets)], 'mon-codex.zip', { type: 'application/zip' }));
    if (!arret) await fini;
}, { octets, arret });

test('onglet fermé pendant l’ouverture : dit au retour, une fois ; rouvrir rend tout et ne dit plus rien', async ({ page, browser }) => {
    const autre = await (await browser.newContext()).newPage();
    await demarrer(autre);
    const octets = await autre.evaluate(async () => {
        await db.set('a2031_groupeEtudiants', [{ da: '9000001', nom: 'Fictif', prenom: 'Alix' }]);
        await db.set('a2031_zzz', ['fin']);
        window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
        return [...new Uint8Array(await (await Codex.generer({ nom: 'Mon codex' })).blob.arrayBuffer())];
    });
    await demarrer(page);
    await page.evaluate(async () => { await db.set('a2030_groupeEtudiants', [{ da: '9000009', nom: 'Avant', prenom: 'Zoé' }]); await db.flush(); });

    await ouvrir(page, octets, 'a2031_zzz');
    await page.waitForFunction(() => window.__arretee === true);
    await page.reload();
    await attendreApplication(page);
    await expect(fenetre(page)).toContainText('« mon-codex.zip » s\'est arrêtée avant la fin');
    const melange = await lire(page);
    expect([melange[0]?.length, melange[1], melange[2]?.length], 'témoin : les deux espaces sont mêlés').toEqual([1, null, 1]);
    await page.keyboard.press('Escape');
    await expect(fenetre(page)).toBeVisible();
    await fenetre(page).getByRole('button', { name: 'Fermer' }).click();
    await expect.poll(async () => (await lire(page))[3]).toBeNull();

    await ouvrir(page, octets, null);
    const apres = await lire(page);
    expect([apres[0].length, apres[1], apres[2], apres[3]]).toEqual([1, ['fin'], null, null]);
    await page.reload();
    await attendreApplication(page);
    await expect(fenetre(page)).toHaveCount(0);
});
