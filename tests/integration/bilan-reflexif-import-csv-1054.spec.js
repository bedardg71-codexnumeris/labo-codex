import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #1054 (10 déc. 2026) — l'import CSV du bilan réflexif s'arrêtait sur
// « genId is not defined » / « CLE_RESULTATS is not defined », puis sur
// rendreInterface ; « Importer un questionnaire » s'arrêtait sur rendreAideHTML.
// Joue les trois chemins dans la vraie page : résultats de démonstration,
// import d'un CSV mappé jusqu'à « Importer les résultats », modale d'import texte.

test('#1054 · bilan réflexif : démo, import CSV et modale d’import sans ReferenceError', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => { if (/is not defined/.test(e.message)) erreurs.push(e.message); });

    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);

    const r = await page.evaluate(async () => {
        window.initialiserBilanReflexif();
        const sortie = {};
        // 1. Résultats de démonstration.
        try { window.BilanReflexifCSV.chargerResultatsDemo(); sortie.demo = 'ok'; }
        catch (e) { sortie.demo = e.message; }

        // 2. Un CSV mappé, puis « Importer les résultats ».
        const etat = window.BilanReflexifCore.etat;
        const q = etat.questionnaire;
        const questions = (q.blocs || []).filter(b => b.actif).flatMap(b => b.questions || []);
        const csv = window.BilanReflexifCSV;
        const lignes = csv.parserCSV('Horodateur;' + questions[0].texte + '\n2026-12-01;Tout à fait d’accord\n', ';');
        etat.donneesCSVParsees = { entetes: lignes[0], donnees: lignes.slice(1), nomFichier: 'essai.csv' };
        etat.mappingImport = csv.mapperColonnes(lignes[0], questions);
        sortie.colonnesMappees = etat.mappingImport.filter(m => m.questionId && !m.ignore).length;
        try { csv.confirmerImport(); sortie.import = 'ok'; }
        catch (e) { sortie.import = e.message; }
        sortie.resultatsEcrits = !!(etat.resultats && /^resultats_/.test(etat.resultats.id));

        // 3. La modale « Importer un questionnaire » et son aide.
        try { window.BilanReflexifTexte.ouvrirModaleImport(); sortie.modale = 'ok'; }
        catch (e) { sortie.modale = e.message; }
        const aide = document.getElementById('bilan-import-aide-conteneur');
        sortie.aideRemplie = !!(aide && aide.innerHTML.length > 0);
        return sortie;
    });

    expect(r.demo).toBe('ok');
    expect(r.colonnesMappees).toBeGreaterThan(0);
    expect(r.colonnesMappees).toBeGreaterThan(0);
    expect(r.import).toBe('ok');
    expect(r.resultatsEcrits).toBe(true);
    expect(r.modale).toBe('ok');
    expect(r.aideRemplie).toBe(true);
    expect(erreurs).toEqual([]);
});
