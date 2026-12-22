import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
// La capture va où `CAPTURES_1103` le dit ; sans lui, aucune capture.
const CAPTURES = process.env.CAPTURES_1103 || '';

// #1103 (Grégoire, 10 déc. 2026, 16 h à 16 h 53) — dans Conception › Grilles de critères, une grille MIXTE (des critères
// analytiques en points et des holistiques) s'affiche EN POINTS : chaque critère et le total (« 50 points »), sans « % ».
// Une grille sans aucun critère analytique garde ses « % ». Grilles FICTIVES.

const MIXTE = {
    id: 'GRILLE_mixte_1103', nom: 'Analyse littéraire (grille mixte fictive)', type: 'analytique',
    criteres: [
        { id: 'CR_a1', nom: 'Compréhension du texte', type: 'analytique', ponderation: 10, niveauSOLO: 'aucun' },
        { id: 'CR_a2', nom: 'Repérage des procédés', type: 'analytique', ponderation: 10, niveauSOLO: 'aucun' },
        { id: 'CR_h1', nom: 'Interprétation', type: 'holistique', ponderation: 15, niveauSOLO: 'aucun' },
        { id: 'CR_h2', nom: 'Qualité de la langue', type: 'holistique', ponderation: 15, niveauSOLO: 'aucun' }
    ]
};
const HOLIS = {
    id: 'GRILLE_holis_1103', nom: 'Grille holistique fictive', type: 'holistique',
    criteres: [
        { id: 'CR_x1', nom: 'Structure', type: 'holistique', ponderation: 20, niveauSOLO: 'aucun' },
        { id: 'CR_x2', nom: 'Rigueur', type: 'holistique', ponderation: 30, niveauSOLO: 'aucun' }
    ]
};

async function ouvrir(page) {
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 20000 });
    await page.evaluate((grilles) => {
        db.setSync('trimestres', [{ id: 'a2032', nom: 'Automne 2032', actif: true }]);
        db.setSync('trimestreActif', 'a2032');
        db.setSync('backupNePlusRappeler', 'true');
        db.setSync('a2032_grillesTemplates', grilles);
    }, [MIXTE, HOLIS]);
    await page.reload();
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 20000 });
    await page.waitForFunction(() => !!db.getSync('migration_pratiqueId_to_configurable_id_done', false), null, { timeout: 20000 });
}

async function charger(page, id) {
    await page.evaluate(async (grilleId) => {
        window.afficherSection('conception');
        window.afficherSousSection('conception-grille-criteres');
        await window.chargerGrilleEnEdition(grilleId);
    }, id);
}

test('#1103 · une grille mixte se lit en points, critère par critère ; une grille holistique garde ses %', async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 1100 });
    await ouvrir(page);

    await charger(page, MIXTE.id);
    const liste = page.locator('#listeCriteres');
    await expect(liste).toContainText('Compréhension du texte (10 points)');
    await expect(liste).toContainText('Interprétation (15 points)');
    await expect(liste).toContainText('Qualité de la langue (15 points)');
    await expect(liste).not.toContainText('%');
    // Le total sous les critères suit la grille chargée (avant : « 0 % », quel que soit son total).
    await expect(page.locator('#totalPonderationAffichage')).toHaveText('50 points');
    if (CAPTURES) await page.locator('#conception-grille-criteres').screenshot({ path: path.join(CAPTURES, '1103-en-points-reel.png'), animations: 'disabled' });

    await charger(page, HOLIS.id);
    await expect(liste).toContainText('Structure (20 %)');
    await expect(liste).toContainText('Rigueur (30 %)');
    await expect(page.locator('#totalPonderationAffichage')).toHaveText(/^50\s%$/);
});
