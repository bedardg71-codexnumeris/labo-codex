import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// La note retenue (Grégoire, 8 déc. 2026, 17 h 12 à 17 h 16), DANS LA VRAIE PAGE, sur la démo.
// Le banc FAIT LE GESTE : il ouvre le profil d'un·e élève, écrit « 59,5 » dans « Note retenue », quitte le champ ; le
// profil redessiné dit « fixée par toi » et la note calculée à côté ; puis il vide le champ : la note calculée reprend.
// Mots PROPOSÉS (rapport du 8 déc., MOT PROPOSÉ). WebKit au Mac.

test('la note retenue : fixée dans le profil, montrée avec la calculée, retirée quand le champ est vidé', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await page.setViewportSize({ width: 1024, height: 1366 });
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        localStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => { const req = indexedDB.deleteDatabase('LaboCodexDB'); req.onsuccess = req.onerror = req.onblocked = () => res(); setTimeout(res, 1500); });
    });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);

    const m = await page.evaluate(async () => {
        const pause = (ms) => new Promise((res) => setTimeout(res, ms));
        await window.activerModeDemo();
        await pause(1500);
        const da = obtenirEtudiantsCoursActif()[0].da;
        const ecrire = async (valeur) => {
            const champ = document.getElementById('note-retenue-saisie');
            if (!champ) return false;
            champ.value = valeur;
            champ.dispatchEvent(new Event('change', { bubbles: true }));
            await pause(900);
            return true;
        };
        const r = { da };
        afficherProfilComplet(da);
        await pause(900);
        r.champ = !!document.getElementById('note-retenue-saisie');
        r.ecrit = await ecrire('59,5');
        r.stock = JSON.parse(JSON.stringify(db.getSync(cle('notesRetenues'), {})));
        r.texte = (document.querySelector('.note-retenue') || {}).textContent || '';
        r.valeurChamp = (document.getElementById('note-retenue-saisie') || {}).value;
        await ecrire('');
        r.stockApres = JSON.parse(JSON.stringify(db.getSync(cle('notesRetenues'), {})));
        r.texteApres = (document.querySelector('.note-retenue') || {}).textContent || '';
        return r;
    });

    expect(erreurs).toEqual([]);
    expect(m.champ).toBe(true);
    expect(m.ecrit).toBe(true);
    expect(m.stock[m.da]).toMatchObject({ note: 59.5 });
    expect(m.texte.replace(/\s+/g, ' ')).toMatch(/59,5\s*%? ?fixée par toi · note calculée : /);
    expect(m.valeurChamp).toBe('59,5');
    expect(m.stockApres[m.da]).toBeUndefined();
    expect(m.texteApres).not.toMatch(/fixée par toi/);
});
