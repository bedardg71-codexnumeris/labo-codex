import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #1128 (10 déc. 2026, décision de Grégoire : « On redonne ») — l'export PDF d'une échelle retrouve un bouton.
// L'ancien bouton vivait dans une zone que rien ne montrait, et sa fonction lisait `window.echelleTemplateActuelle`,
// qui n'existe pas (echelles.js la garde dans son IIFE) : il ne pouvait jamais exporter. Le neuf est dans la fiche, à côté de « Dupliquer ».
// Écrit et éprouvé sous Chromium (session cloud) ; le verdict WebKit se prend sur le Mac.
//
// BREAK-TEST (10 déc. 2026) : la fonction remise à lire `window.echelleTemplateActuelle` → (b) rougit (aucun
// téléchargement) ; la ligne qui montre le bouton retirée de `chargerEchellePourModif` → (a) rougit.

const SEMER = `async () => {
    db.setSync('trimestres', [{ id: 'a2026', nom: 'Automne 2026', annee: 2026, session: 'A', actif: true }]);
    db.setSync('trimestreActif', 'a2026');
    // security-ok: fixtures littérales écrites par le spec, aucune source externe.
    await db.set(cle('echellesTemplates'), [{ id: 'ECH_PDF', nom: 'Échelle du banc', dansBibliotheque: true, niveaux: [
        { code: 'I', nom: 'Insuffisant', min: 0, max: 59, valeurCalcul: 40, couleur: '#c62828' },
        { code: 'M', nom: 'Maîtrisé', min: 60, max: 100, valeurCalcul: 80, couleur: '#2e7d32' }
    ] }]);
    window.afficherSection('conception');
}`;

test('#1128 · la fiche d\'une échelle ouverte porte « Exporter en PDF », et le geste télécharge le PDF', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('dialog', (d) => { erreurs.push('dialogue : ' + d.message()); d.dismiss().catch(() => {}); });
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 20000 });
    await page.evaluate(eval(SEMER));

    const bouton = page.locator('#btnExporterPDFEchelle');
    // (a) caché tant qu'aucune échelle n'est ouverte, montré à l'ouverture, avec les mots de celui de la cartouche.
    await expect(bouton).toHaveClass(/u-hide/);
    await page.evaluate(() => window.chargerEchellePourModif('ECH_PDF'));
    await expect(bouton).not.toHaveClass(/u-hide/);
    await expect(bouton).toHaveText('Exporter en PDF');

    // (b) le geste produit un fichier PDF.
    const [telechargement] = await Promise.all([
        page.waitForEvent('download', { timeout: 15000 }),
        bouton.evaluate((el) => el.click())
    ]);
    // Le nom proposé dépend du navigateur (sous Chromium en file://, « download ») : on juge le contenu.
    const fichier = await telechargement.path();
    const debut = (await import('node:fs')).readFileSync(fichier).subarray(0, 5).toString('latin1');
    expect(debut).toBe('%PDF-');
    expect(erreurs).toEqual([]);
});
