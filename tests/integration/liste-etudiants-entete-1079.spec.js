import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #1079 (2.92), 24 déc. 2026 — LA LISTE COLLÉE, DANS LA VRAIE PAGE.
//
// Avant : le « Oui » d'une colonne « Mesure d'aide » (sixième colonne) entrait comme une SA.
// Le banc fait le geste : coller, « Prévisualiser », lire l'aperçu, confirmer, lire le stock.
// Les règles de lecture, cas par cas : tests/unit/liste-etudiants-entete-1079.test.js. Données fictives.

async function demarrer(page) {
    page.on('dialog', (d) => d.dismiss());
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        localStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => { const r = indexedDB.deleteDatabase('LaboCodexDB'); r.onsuccess = r.onerror = r.onblocked = () => res(); setTimeout(res, 1500); });
    });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => { await window.activerModeDemo(); await new Promise((res) => setTimeout(res, 1500)); });
}

async function collerEtPrevisualiser(page, lignes) {
    return page.evaluate(async (lignes) => {
        document.getElementById('v2-donneesCollees').value = lignes.join('\n');
        document.querySelector('[data-action="previsualiserDonneesV2"]').click();
        await new Promise((res) => setTimeout(res, 500));
        const table = document.querySelector('#v2-previewTable table');
        return {
            titres: Array.from(table.querySelectorAll('thead th')).map((th) => th.textContent.trim()),
            lignes: Array.from(table.querySelectorAll('tbody tr')).map((tr) => Array.from(tr.querySelectorAll('td')).map((td) => td.textContent.trim())),
        };
    }, lignes);
}

async function confirmerEtLire(page, das) {
    return page.evaluate(async (das) => {
        document.getElementById('v2-btnConfirmerImport').click();
        await new Promise((res) => setTimeout(res, 1200));
        return (db.getSync(cle('groupeEtudiants'), []) || []).filter((e) => das.includes(String(e.da)))
            .map((e) => ({ da: e.da, sa: e.sa, caf: e.caf }));
    }, das);
}

test('#1079 (2.92) · avec une ligne de titres, « Mesure d\'aide » n\'entre pas comme une SA, et l\'aperçu le montre', async ({ page }) => {
    test.setTimeout(120000);
    await demarrer(page);
    const apercu = await collerEtPrevisualiser(page, [
        'DA\tGroupe\tNom\tPrénom\tProgramme\tMesure d\'aide\tSA',
        '1079001\t00002\tCastor\tJovial\t300.A0\tOui\t',
        '1079002\t00002\tLoutre\tVive\t200.B1\t\tOui',
    ]);
    expect(apercu.titres).toEqual(['DA', 'Groupe', 'Nom', 'Prénom', 'Programme', 'SA', 'Mesure d\'aide', 'À l\'import']);
    expect(apercu.lignes.map((l) => [l[0], l[5], l[6]])).toEqual([['1079001', '', 'Oui'], ['1079002', 'Oui', '']]);
    expect(await confirmerEtLire(page, ['1079001', '1079002'])).toEqual([
        { da: '1079001', sa: '', caf: 'Oui' },
        { da: '1079002', sa: 'Oui', caf: '' },
    ]);
});

test('#1079 (2.92) · sans ligne de titres, sept colonnes : seule la septième donne la SA', async ({ page }) => {
    test.setTimeout(120000);
    await demarrer(page);
    const apercu = await collerEtPrevisualiser(page, [
        '1079003\t00002\tCastor\tJovial\t300.A0\tOui\t',
        '1079004\t00002\tLoutre\tVive\t200.B1\t\tOui',
    ]);
    expect(apercu.titres).toEqual(['DA', 'Groupe', 'Nom', 'Prénom', 'Programme', 'SA', 'À l\'import']);
    expect(apercu.lignes.map((l) => [l[0], l[5]])).toEqual([['1079003', ''], ['1079004', 'Oui']]);
    expect(await confirmerEtLire(page, ['1079003', '1079004'])).toEqual([
        { da: '1079003', sa: '', caf: '' },
        { da: '1079004', sa: 'Oui', caf: '' },
    ]);
});
