import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// SUIVI LONGITUDINAL, LOT C (26 déc. 2026) — LE RAPPEL DE L'ACCUEIL, SUR LE VRAI ÉCRAN.
// Un registre FICTIF avec un suivi « à fermer » (toutes les notes des cours visés sont là) : l'accueil le dit en une
// ligne, sans nom ni DA, et son bouton mène, par un vrai toucher, à Labo › Suivi longitudinal où le geste attend.
// Sans suivi à fermer, l'accueil ne montre rien.

const REGISTRE = {
    format: 'registre-longitudinal', version: 1, modeles: { grilles: {}, echelles: {} },
    regles: { '601-101-MQ': { coursVises: ['601-102-MQ'], trimestresDAttente: 2 } },
    eleves: {
        2000001: {
            da: '2000001', nom: 'Assidu-Fictif', prenom: 'Alice', inscritLe: '2026-01-10',
            dossiers: [{ capteLe: '2026-01-10T10:00:00.000Z', trimestre: 'a2025', coursId: 'C101', coursCode: '601-101-MQ', coursNom: 'Écriture et littérature', evaluations: [], grillesIds: [], echellesIds: [] }],
            resultatsUlterieurs: [{ cours: '601-102-MQ', trimestre: 'H2026', note: 78 }]
        }
    }
};

test('le rappel de l\'accueil : absent sans suivi à fermer ; présent, sans nom, et son bouton mène au geste', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.setViewportSize({ width: 820, height: 1100 });
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 30000 });
    const attendre = () => page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 30000 });
    // Un trimestre actif et un groupe FICTIFS : l'accueil complet, pas l'écran de premier lancement.
    await page.evaluate(async () => {
        await db.set('trimestres', [{ id: 'h2032', nom: 'Hiver 2032', actif: true }]);
        await db.set('trimestreActif', 'h2032');
        await db.set('cours', [{ id: 'C101', codeCours: '601-101-MQ', nomCours: 'Écriture et littérature' }]);
        await db.set('h2032_groupeEtudiants', [{ id: 11, da: '2032011', prenom: 'Florence', nom: 'Gauthier-Fictif', groupe: '00001' }]);
    });
    await page.reload();
    await attendre();
    await expect(page.locator('.accueil-rappel-suivis')).toHaveCount(0);

    await page.evaluate(async (registre) => { await window.db.set('registreLongitudinal', registre); }, REGISTRE);
    await page.reload();
    await attendre();
    const rappel = page.locator('.accueil-rappel-suivis');
    await expect(rappel).toBeVisible();
    await expect(rappel).toContainText('1 suivi est à fermer');
    await expect(rappel).not.toContainText('Alice');
    await expect(rappel).not.toContainText('2000001');
    const bouton = rappel.locator('button');
    const boite = await bouton.boundingBox();
    expect(boite.height).toBeGreaterThanOrEqual(44);
    await rappel.screenshot({ path: 'test-results/suivi-borne-lot-c-rappel-accueil.png' });

    await bouton.click({ timeout: 3000 });
    await expect(page.locator('#suivi-longitudinal')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('#rl-btn-fermer-suivis')).toBeVisible({ timeout: 5000 });
});
