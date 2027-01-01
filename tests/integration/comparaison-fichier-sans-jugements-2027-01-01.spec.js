import { test, expect } from '@playwright/test';
import { entrerDansLaDemo, ouvrirLeTableau, chargerUnFichierFictif } from './harness/parcours-de-comparaison.js';

// LABO › COMPARAISON, « DES GROUPES » : UN FICHIER FAIT AVANT QUE LE JUGEMENT SANS GRILLE PARTE (1er janv. 2027).
// Avant la version 1.3 des règles d'anonymisation, le fichier écartait le jugement « acceptable ou non » d'un résultat
// noté au tableau de notation : ses notes en spécifications ne se relisent pas. La relecture le nomme
// (`champsEcartesLus`), l'écran le dit sous « Note non constructible ». Tout se joue dans la démo (données fictives).

const AVIS = '.comptri-ligne-nonconstr .comptri-fichier-d-avant';

/** Charge un fichier fictif de la démo ; `vieilli` lui fait dire, comme un fichier d'avant, qu'il a écarté le jugement. */
async function ajouterUnFichier(page, sceau, vieilli) {
    if (vieilli) {
        await page.evaluate(() => {
            const vrai = window.CodexDataAnonyme.construire;
            window.CodexDataAnonyme.construire = function() {
                const session = vrai.apply(this, arguments);
                const a = session.document.metadata.anonymisation;
                a.champs_ecartes = (a.champs_ecartes || []).concat(['evaluationsSauvegardees.acceptable']);
                window.CodexDataAnonyme.construire = vrai;
                return session;
            };
        });
    }
    const cle = await chargerUnFichierFictif(page, sceau, 'GC_DEMO', '');
    await page.click('[data-ct-action="ajouter"]');
    const i = (await page.locator('[data-ct-source]').count()) - 1;
    await page.selectOption('[data-ct-source="' + i + '"]', cle);
    await page.waitForFunction((n) => window.ComparateurTrimestres._etat().calculs[n].etat === 'pret', i, { timeout: 30000 });
    return i;
}

test.describe('Labo › Comparaison : le fichier fait sans les jugements « acceptable ou non »', () => {
    test.describe.configure({ timeout: 90000 });

    test('un fichier d’avant le dit sous « Note non constructible », dans sa colonne seulement ; un fichier d’aujourd’hui ne dit rien', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLeTableau(page);
        await expect(page.locator(AVIS)).toHaveCount(0);

        const neuf = await ajouterUnFichier(page, 'sceau-neuf', false);
        expect((await page.evaluate((n) => window.ComparateurTrimestres._etat().calculs[n].resume.champsEcartesLus, neuf))).toEqual([]);
        await expect(page.locator(AVIS)).toHaveCount(0);

        const vieux = await ajouterUnFichier(page, 'sceau-d-avant', true);
        expect((await page.evaluate((n) => window.ComparateurTrimestres._etat().calculs[n].resume.champsEcartesLus, vieux))).toEqual(['evaluationsSauvegardees.acceptable']);
        await expect(page.locator(AVIS)).toHaveCount(1);
        await expect(page.locator(AVIS)).toContainText('ses notes en spécifications ne se relisent pas');
        await expect(page.locator(AVIS)).toContainText('Refais-le à partir du trimestre');
        if (process.env.PHOTO) await page.locator('.comptri-ligne-nonconstr').screenshot({ path: process.env.PHOTO });
    });
});
