import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// UN CODEX DE LA 1.0 GARDE SA PRATIQUE — 31 DÉCEMBRE 2026 (1.318.1, vérification C1)
// =======================================================================
// En 1.0, la pratique choisie n'était écrite que dans les modalités du trimestre. À l'ouverture, le groupe la reçoit, et la
// vérification d'écriture n'annule plus cette mise à niveau. Elle répare toujours une copie périmée. Données fictives.

const indexHtml = 'file://' + path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), 'index.html');
const demarrer = async (page) => { await page.goto(indexHtml); await attendreApplication(page); };

test('la pratique choisie en 1.0 suit le groupe à l’ouverture et après un rechargement', async ({ page, browser }) => {
    const autre = await (await browser.newContext()).newPage();
    await demarrer(autre);
    const octets = await autre.evaluate(async () => {
        await db.set('trimestres', [{ id: 'a2031', nom: 'Automne 2031', session: 'A', annee: '2031', actif: true }]);
        await db.set('a2031_groupesCours', [{ id: 'GC_FICTIF', nom: 'Fictif', groupeNum: '01', trimestreId: 'a2031', pratiqueId: null, actif: true }]);
        await db.set('a2031_pratiquesConfigurables', [{ id: 'PR_FICTIVE', nom: 'Ma pratique', type: 'standards' }]);
        await db.set('a2031_modalitesEvaluation', { pratique: 'PR_FICTIVE' });
        window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
        return [...new Uint8Array(await (await Codex.generer({ nom: 'Mon codex' })).blob.arrayBuffer())];
    });
    await demarrer(page);
    await page.evaluate(async (o) => { await Codex.charger(new File([Uint8Array.from(o)], 'codex-1-0.zip', { type: 'application/zip' })); }, octets);
    const pratiques = () => page.evaluate(async () => { await db.flush(); return (await db.get('a2031_groupesCours', [])).map((g) => g.pratiqueId); });
    await expect.poll(pratiques).toEqual(['PR_FICTIVE']);
    await page.reload();
    await attendreApplication(page);
    expect(await pratiques()).toEqual(['PR_FICTIVE']);
});
