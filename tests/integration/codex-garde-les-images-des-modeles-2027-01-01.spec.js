import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// 1.322 (1er janv. 2027) — OUVRIR UN CODEX GARDE LES IMAGES DES TABLEAUX MODÈLES D'ICI
// =======================================================================
//
// Constat B de l'audit du 1er janvier 2027 : un codex qui ne porte pas la bibliothèque des tableaux modèles
// (tout codex d'avant elle) laisse en place les modèles de l'appareil, puisque la clé est globale, mais la
// purge de l'ouverture retirait leurs images : elle ne lisait que les listes du FICHIER.
//
// Ici : un codex écrit AVANT qu'un modèle existe ; un modèle avec une image est posé ; le codex est rouvert.
// La liste des images reste, donc son fichier doit rester. Une image que plus rien ne désigne part toujours.

test('1.322 · le codex rouvert ne porte pas la bibliothèque : l\'image du modèle d\'ici reste', async ({ page }) => {
    test.setTimeout(90000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.goto(indexHtml);
    await attendreApplication(page);

    const r = await page.evaluate(async () => {
        for (const n of Object.keys(window.uiDialogues)) if (typeof window.uiDialogues[n] === 'function') window.uiDialogues[n] = async () => true;
        window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
        // Le magasin des fichiers : le WebKit d'essai refuse un Blob dans IndexedDB (« IndexedDB transaction error »,
        // vu sur le Mac). Il est tenu en mémoire, comme dans e3-renvoyer-trimestre.spec.js : la VRAIE pile
        // travauxStockage → db.storeBlob / getBlob / deleteBlob / listBlobIds s'en sert, purge de l'ouverture comprise.
        const magasin = new Map();
        window.db.storeBlob = async (enr) => { magasin.set(enr.id, enr); };
        window.db.getBlob = async (id) => magasin.get(id) || null;
        window.db.deleteBlob = async (id) => { magasin.delete(id); };
        window.db.listBlobIds = async () => [...magasin.keys()];
        // 1. Le codex d'avant : aucune bibliothèque de tableaux modèles.
        const avant = await window.Codex.generer({ confirmerCopiesManquantes: async () => true });
        const fichier = new File([await avant.blob.arrayBuffer()], 'codex-fictif-avant.zip', { type: 'application/zip' });
        // 2. Un modèle d'ici, avec son image ; et un fichier que rien ne désigne.
        const image = new Blob([new Uint8Array(2000).fill(7)], { type: 'image/jpeg' });
        await window.travauxStockage.stockerBlob('TI_modele_fictif', image, '', '');
        await window.travauxStockage.stockerBlob('TI_sans_liste', image, '', '');
        window.db.setSync('imagesTableauxBibliotheque', [{ id: 'TI_modele_fictif', typeMIME: 'image/jpeg', tailleFichier: 2000 }]);
        await window.db.flush();
        // 3. Le codex d'avant est rouvert.
        const res = await window.Codex.charger(fichier);
        await window.db.flush();
        return {
            ouvert: !!(res && res.stats),
            liste: await window.db.get('imagesTableauxBibliotheque', null),
            imageDuModele: !!(await window.travauxStockage.recupererBlob('TI_modele_fictif')),
            fichierSansListe: !!(await window.travauxStockage.recupererBlob('TI_sans_liste'))
        };
    });

    expect(r.ouvert).toBe(true);
    expect(r.liste).toEqual([{ id: 'TI_modele_fictif', typeMIME: 'image/jpeg', tailleFichier: 2000 }]);
    expect(r.imageDuModele).toBe(true);        // ⭐ perdue avant la 1.322
    expect(r.fichierSansListe).toBe(false);    // la purge fait toujours son travail
    expect(erreurs).toEqual([]);
});
