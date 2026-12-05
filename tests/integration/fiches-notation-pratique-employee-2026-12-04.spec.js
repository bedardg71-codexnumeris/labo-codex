import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// FICHES DE LA NOTATION, POINT 1 (#1057, 4 déc. 2026) — UNE PRATIQUE QU'UN GROUPE-COURS EMPLOIE NE SE SUPPRIME PAS.
// Rapport : plans de travail/RAPPORT-2026-12-04-fiches-notation.md.
// Les chemins qui suppriment une pratique du trimestre : le bouton de la fiche, le menu ⋮ de la rangée, le gestionnaire
// (comparateur). Chacun refuse, nomme le groupe-cours, ne pose ni la question du codex ni « Supprimer ? », et la
// pratique reste. Une pratique que personne n'emploie se supprime comme avant.
// Écrit et éprouvé sous Chromium. Jeux d'essai littéraux ; aucun nom de personne.

/** Deux pratiques et un groupe-cours qui désigne la première. security-ok : jeu d'essai littéral d'un test. */
async function semer(page) {
    await page.evaluate(() => {
        db.setSync(cle('pratiquesConfigurables'), [
            { id: 'pratique_banc_employee', nom: 'Banc — employée', type: 'sommative', dansBibliotheque: true, configuration: { type: 'sommative' } },
            { id: 'pratique_banc_libre', nom: 'Banc — libre', type: 'sommative', dansBibliotheque: true, configuration: { type: 'sommative' } }
        ]);
        db.setSync(cle('groupesCours'), [{ id: 'gc_banc', nom: 'Groupe du banc', groupeNum: '00001', pratiqueId: 'pratique_banc_employee' }]);
        // La fenêtre du codex (#1007) a ses bancs : ici, on compte seulement si elle est proposée.
        window.__codex = 0;
        Codex.proposerAvantSuppression = async () => { window.__codex++; return true; };
    });
}
const ids = (page) => page.evaluate(() => (db.getSync(cle('pratiquesConfigurables'), []) || []).map((p) => p.id));

for (const chemin of ['supprimerPratiqueMateriel', 'supprimerPratiqueDefinitivement']) {
    test(`${chemin} : la pratique employée est refusée, le groupe-cours est nommé ; la pratique libre part`, async ({ page }) => {
        const dialogues = [];
        page.on('dialog', async (d) => { dialogues.push({ type: d.type(), message: d.message() }); await d.accept(); });
        await page.goto(indexHtml);
        await attendreApplication(page);
        await semer(page);
        const nomAffiche = await page.evaluate(() => nomAfficheGroupeCours(db.getSync(cle('groupesCours'), [])[0]));

        await page.evaluate(async (c) => { await window[c]('pratique_banc_employee'); }, chemin);
        expect(await ids(page)).toEqual(['pratique_banc_employee', 'pratique_banc_libre']);
        expect(await page.evaluate(() => window.__codex)).toBe(0);   // le refus passe AVANT la proposition du codex
        // Un seul dialogue : le refus. Pas de « Supprimer ? ».
        expect(dialogues.map((d) => d.type)).toEqual(['alert']);
        expect(dialogues[0].message).toContain('Impossible de supprimer la pratique « Banc — employée ».');
        expect(dialogues[0].message).toContain(`Le groupe-cours « ${nomAffiche} » emploie la pratique « Banc — employée ».`);
        expect(dialogues[0].message).toContain('Choisis d\'abord une autre pratique pour ce groupe-cours');

        dialogues.length = 0;
        await page.evaluate(async (c) => { await window[c]('pratique_banc_libre'); }, chemin);
        expect(await ids(page)).toEqual(['pratique_banc_employee']);
        expect(dialogues.some((d) => d.type === 'alert')).toBe(false);
        expect(await page.evaluate(() => window.__codex)).toBe(1);   // une suppression permise propose le codex, comme avant
    });
}

test('le groupe-cours reçoit une autre pratique : la première se supprime alors', async ({ page }) => {
    page.on('dialog', async (d) => { await d.accept(); });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await semer(page);
    await page.evaluate(() => { const g = db.getSync(cle('groupesCours'), []); g[0].pratiqueId = 'pratique_banc_libre'; db.setSync(cle('groupesCours'), g); });   // security-ok: jeu d'essai littéral
    await page.evaluate(async () => { await window.supprimerPratiqueMateriel('pratique_banc_employee'); });
    expect(await ids(page)).toEqual(['pratique_banc_libre']);
});

test('le gestionnaire (comparateur) refuse aussi, par la même règle', async ({ page }) => {
    await page.goto(indexHtml);
    await attendreApplication(page);
    await semer(page);
    const erreur = await page.evaluate(async () => { try { await PratiqueManager.supprimerPratique('pratique_banc_employee'); return null; } catch (e) { return e.message; } });
    expect(erreur).toContain('emploie la pratique « Banc — employée ».');
    expect(await ids(page)).toEqual(['pratique_banc_employee', 'pratique_banc_libre']);
});

/* BREAK-TESTS (5 déc. 2026 ; source restaurée après chacun) :
 *   1. js/pratiques-gestion.js, `refuserSuppressionSiEmployeeMat` rend toujours faux → rouges : les deux chemins (la pratique
 *      employée part) ; l'essai Vitest des ancres reste vert (l'appel est là), d'où ce banc.
 *   2. js/pratiques/pratique-registre.js, comparaison `g.pratiqueId === pratiqueId` sans normalisation → rouge : Vitest,
 *      « compare les ids normalisés ».
 *   3. js/pratiques/pratique-manager.js, le refus retiré → rouge : « le gestionnaire (comparateur) refuse aussi ».
 */
