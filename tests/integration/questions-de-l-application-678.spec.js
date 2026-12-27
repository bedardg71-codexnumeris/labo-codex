import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// #678, lot A de la 1.301 (24 déc. 2026) — LES QUESTIONS DE LA CONCEPTION PASSENT PAR LES FENÊTRES DE L'APPLICATION.
//
// Les 29 `confirm()` et 4 `prompt()` de cartouches.js, grilles.js, echelles.js, travaux-ui.js et
// productions-import-export.js sont partis (sentinelle `sentinelle-678-conception-et-productions-sans-alert`).
// Un essai par famille de geste, chacun avec son REFUS :
//   · SUPPRIMER  — une grille sans cartouche : la question d'avant, un bouton rouge « Supprimer », le focus sur « Annuler » ;
//   · REMPLACER  — une échelle qu'une production emploie : l'échelle de remplacement se COCHE (plus de numéro à taper),
//                  « Remplacer » reste inerte tant que rien n'est coché ;
//   · NOMMER     — dupliquer une grille : le nom proposé est dans le champ, « Dupliquer » l'écrit.
// Dans chaque essai, une fenêtre du navigateur (`dialog`) qui s'ouvrirait fait échouer l'essai.
//
// ▣ BREAK-TEST (fait au lot, voir `plans de travail/RAPPORT-2026-12-24-questions-du-navigateur-678.md`) : remettre
//   `confirm(` dans `supprimerGrilleAvecPorteDeSortie` rend le premier essai rouge (« fenêtre du navigateur »).
//
// Données FICTIVES. ⚠ Chromium (`playwright.chromium.config.js`) n'est pas Safari : un vert ici est un indice.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.resolve(__dirname, '..', '..', 'index.html');

const GRILLE = { id: 'GRILLE_678', nom: 'Grille fictive 678', type: 'holistique', isDemo: false,
    criteres: [{ id: 'CR_678_A', nom: 'Pertinence fictive', type: 'holistique', ponderation: 100 }] };
const niveaux = () => [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 59 }, { code: 'D', nom: 'Développement', min: 60, max: 74 },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 84 }, { code: 'E', nom: 'Étendu', min: 85, max: 100 }
];
const ECHELLE_A = { id: 'ECH_678_A', nom: 'Échelle fictive employée', isDemo: false, config: { type: 'IDME' }, niveaux: niveaux() };
const ECHELLE_B = { id: 'ECH_678_B', nom: 'Échelle fictive de remplacement', isDemo: false, config: { type: 'IDME' }, niveaux: niveaux() };
const PRODUCTION = { id: 'PROD_678', titre: 'Production fictive 678', type: 'examen', echelleId: ECHELLE_A.id, ponderation: 20, isDemo: false };

async function ouvrir(page, section, semer) {
    const natives = [];
    page.on('dialog', async (d) => { natives.push(d.type() + ' : ' + d.message()); await d.dismiss(); });
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 20000 });
    await page.evaluate(() => {
        db.setSync('trimestres', [{ id: 'a2032', nom: 'Automne 2032', actif: true }]);
        db.setSync('trimestreActif', 'a2032');
        db.setSync('backupNePlusRappeler', 'true');
    });
    await page.reload();
    await attendreApplication(page);
    await page.evaluate(async ({ semer, section }) => {
        // security-ok: banc, des données fictives dans un contexte neuf
        for (const [k, v] of Object.entries(semer)) await db.set(cle(k), v);
        await db.flush();
        naviguerVers('conception', section);
    }, { semer, section });
    return { natives, erreurs };
}

const fenetre = (page) => page.locator('#overlay-ui-dialogue');
const bouton = (page, nom) => fenetre(page).locator('.modal-actions button', { hasText: new RegExp('^' + nom + '$') });
/** #1007 : sans codex à jour, sa proposition précède la question ; « … sans codex » y mène. */
async function passerLaPropositionDuCodex(page) {
    const sansCodex = fenetre(page).locator('.modal-actions button', { hasText: /sans codex$/ });
    await expect(sansCodex).toBeVisible();
    await sansCodex.click();
}
const idsDe = (page, cleFamille) => page.evaluate(async (k) => ((await db.get(cle(k))) || []).map((x) => x.id), cleFamille);

test.describe('#678 · lot A (1.301) — les questions de la Conception, dans les fenêtres de l\'application', () => {
    test('SUPPRIMER une grille : question d\'avant, bouton rouge, focus sur « Annuler » ; refusée puis acceptée', async ({ page }) => {
        const { natives, erreurs } = await ouvrir(page, 'grille-criteres', { grillesTemplates: [GRILLE] });

        // Le refus.
        await page.evaluate((id) => { window.__fin678 = supprimerGrilleDefinitivement(id); }, GRILLE.id);
        await passerLaPropositionDuCodex(page);
        await expect(fenetre(page).locator('.modal-section p')).toHaveText('Supprimer la grille « Grille fictive 678 » ?');
        await expect(bouton(page, 'Supprimer')).toHaveClass(/btn-supprimer/);
        await expect(bouton(page, 'Annuler')).toBeFocused();
        // Rien n'est parti pendant que la question est ouverte.
        expect(await idsDe(page, 'grillesTemplates')).toContain(GRILLE.id);
        await bouton(page, 'Annuler').click();
        await page.evaluate(() => window.__fin678);
        await expect(fenetre(page)).toHaveCount(0);
        expect(await idsDe(page, 'grillesTemplates')).toContain(GRILLE.id);

        // Échap vaut un refus.
        await page.evaluate((id) => { window.__fin678 = supprimerGrilleDefinitivement(id); }, GRILLE.id);
        await passerLaPropositionDuCodex(page);
        await expect(bouton(page, 'Supprimer')).toBeVisible();
        await page.keyboard.press('Escape');
        await page.evaluate(() => window.__fin678);
        expect(await idsDe(page, 'grillesTemplates')).toContain(GRILLE.id);

        // L'accord.
        await page.evaluate((id) => { window.__fin678 = supprimerGrilleDefinitivement(id); }, GRILLE.id);
        await passerLaPropositionDuCodex(page);
        await bouton(page, 'Supprimer').click();
        await page.evaluate(() => window.__fin678);
        expect(await idsDe(page, 'grillesTemplates')).not.toContain(GRILLE.id);

        expect(natives, 'aucune fenêtre du navigateur').toEqual([]);
        expect(erreurs).toEqual([]);
    });

    test('REMPLACER une échelle employée : l\'échelle se coche, « Remplacer » attend le choix ; refusée puis acceptée', async ({ page }) => {
        const { natives, erreurs } = await ouvrir(page, 'echelle-performance',
            { echellesTemplates: [ECHELLE_A, ECHELLE_B], productions: [PRODUCTION] });
        const echelleDeLaProduction = () => page.evaluate(async () => ((await db.get(cle('productions'))) || []).find((p) => p.id === 'PROD_678').echelleId);

        // Le refus.
        await page.evaluate((id) => { window.__fin678 = supprimerEchelleDepuisSidebar(id); }, ECHELLE_A.id);
        await passerLaPropositionDuCodex(page);
        const question = fenetre(page).locator('#ui-dialogue-question');
        await expect(question).toContainText('Supprimer l\'échelle «Échelle fictive employée», c\'est la remplacer');
        await expect(question).toContainText('Par quelle échelle la remplacer ?');
        await expect(question).not.toContainText('Entre le numéro');
        // La liste : l'autre échelle aux mêmes niveaux y est, rien n'est coché, « Remplacer » est inerte.
        const option = fenetre(page).locator('.ui-dialogue-choix-ligne', { hasText: 'Échelle fictive de remplacement' });
        await expect(option).toHaveCount(1);
        await expect(fenetre(page).locator('input[type="radio"]:checked')).toHaveCount(0);
        await expect(bouton(page, 'Remplacer')).toBeDisabled();
        await bouton(page, 'Annuler').click();
        await page.evaluate(() => window.__fin678);
        expect(await idsDe(page, 'echellesTemplates')).toContain(ECHELLE_A.id);
        expect(await echelleDeLaProduction()).toBe(ECHELLE_A.id);

        // L'accord.
        await page.evaluate((id) => { window.__fin678 = supprimerEchelleDepuisSidebar(id); }, ECHELLE_A.id);
        await passerLaPropositionDuCodex(page);
        await fenetre(page).locator('.ui-dialogue-choix-ligne', { hasText: 'Échelle fictive de remplacement' }).locator('input[type="radio"]').check();
        await expect(bouton(page, 'Remplacer')).toBeEnabled();
        await bouton(page, 'Remplacer').click();
        await page.evaluate(() => window.__fin678);
        expect(await idsDe(page, 'echellesTemplates')).not.toContain(ECHELLE_A.id);
        expect(await echelleDeLaProduction()).toBe(ECHELLE_B.id);

        expect(natives, 'aucune fenêtre du navigateur').toEqual([]);
        expect(erreurs).toEqual([]);
    });

    test('NOMMER la copie d\'une grille : le nom proposé est dans le champ ; refusée, aucune copie ; acceptée, la copie porte le nom saisi', async ({ page }) => {
        const { natives, erreurs } = await ouvrir(page, 'grille-criteres', { grillesTemplates: [GRILLE] });
        const noms = () => page.evaluate(async () => ((await db.get(cle('grillesTemplates'))) || []).map((g) => g.nom));

        // Le refus.
        await page.evaluate((id) => { window.__fin678 = dupliquerGrille(id); }, GRILLE.id);
        await expect(fenetre(page)).toBeVisible();
        await expect(fenetre(page).locator('.modal-titre')).toHaveText('Dupliquer la grille');
        const champ = fenetre(page).locator('#ui-dialogue-saisie');
        await expect(champ).toHaveValue('Grille fictive 678 (copie)');
        await bouton(page, 'Annuler').click();
        await page.evaluate(() => window.__fin678);
        expect((await noms()).filter((n) => /678/.test(n))).toEqual(['Grille fictive 678']);

        // L'accord, avec un nom saisi.
        await page.evaluate((id) => { window.__fin678 = dupliquerGrille(id); }, GRILLE.id);
        await fenetre(page).locator('#ui-dialogue-saisie').fill('Grille fictive 678, seconde');
        await bouton(page, 'Dupliquer').click();
        await page.evaluate(() => window.__fin678);
        expect((await noms()).filter((n) => /678/.test(n)).sort()).toEqual(['Grille fictive 678', 'Grille fictive 678, seconde']);

        expect(natives, 'aucune fenêtre du navigateur').toEqual([]);
        expect(erreurs).toEqual([]);
    });
});
