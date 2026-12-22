import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
// 19 oct. 2026 : l'assistant qui lisait F6 est retiré ; son modèle (lu, préparé, passages écartés) est figé.
const F6 = JSON.parse(readFileSync(path.join(__dirname, '..', 'fixtures', 'materiel', 'modeles-assistant-figes.json'), 'utf8')).modeles['icônes C3 · F6, passages écartés'];

// RELECTURE DE COWORK DU 17 OCT. 2026 (C3), dans un vrai WebKit : l'icône « i » du type de critère, dans
// Grilles de critères, désigne une clé du catalogue (`grille-type-critere-detail`) sans élément de ce
// nom ; elle n'ouvrait rien. Elle ouvre maintenant l'aide « Type de critère d'évaluation ».
// Chemin : la grille fictive F6 créée par la création d'« Apporter mon matériel » (`materielCreation.creer`),
// puis ouverte dans Grilles de critères. Assistance active (le défaut).
// 19 oct. 2026 : l'assistant en sept étapes est RETIRÉ ; son modèle de F6 (lu, préparé, passages écartés)
// est figé, créé par `materielCreation.creer`, puis ouvert comme `materiel.voir` l'ouvre.

async function ouvrirConception(page) {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 20000 });
    await page.evaluate(() => {
        db.setSync('trimestres', [{ id: 'a2032', nom: 'Automne 2032', actif: true }]);
        db.setSync('trimestreActif', 'a2032');
        db.setSync('backupNePlusRappeler', 'true');
    });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 20000 });
    // Un témoin, pas un délai : le dernier drapeau des migrations de démarrage (main.js, auDbReady)
    // et la zone de collage qui écoute « coller » (materiel.js, au DOMContentLoaded).
    await page.waitForFunction(() => !!db.getSync('migration_pratiqueId_to_configurable_id_done', false)
        && document.getElementById('materiel-zone-collage')?.dataset.materielBranche === '1', null, { timeout: 20000 });
    await page.evaluate(() => window.afficherSection('conception'));
    await expect(page.locator('#conception-materiel')).toBeVisible();
}

/** Le modèle de F6, créé ; puis ouvert dans Grilles de critères. */
async function creerEtOuvrir(page, modele) {
    const r = await page.evaluate(async (m) => {
        const cree = await window.materielCreation.creer(m);
        if (cree.erreur) return { erreur: cree.erreur };
        window.afficherSousSection('conception-grille-criteres');
        await window.ouvrirGrilleDepuisListe(cree.resume.ids.grille);
        return { erreur: null };
    }, modele);
    expect(r.erreur).toBeNull();
}

// ↻ 2 déc. 2026, lot « points i » : les icônes de la Conception qui désignaient une clé du catalogue sont parties avec
// leurs fiches, et le repli qui les ouvrait aussi (accompagnement.js). Ce qui reste vrai, et que cet essai tient à
// l'écran : dans l'éditeur d'une grille, chaque icône « Conseil » restante désigne un élément qui existe, et aucune ne
// se plaint d'une cible introuvable quand on la touche.
test('C3 · dans Grilles de critères, plus aucune icône ne désigne une fiche du catalogue ; chacune a son élément', async ({ page }) => {
    const erreurs = [], avertissements = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'warning' && /target non trouvé/.test(m.text())) avertissements.push(m.text()); });
    await ouvrirConception(page);
    expect(await page.evaluate(() => document.body.classList.contains('aide-contextuelle-active'))).toBe(true);
    await creerEtOuvrir(page, F6);

    await expect(page.locator('#listeCriteres')).toBeVisible();
    await expect(page.locator('#listeCriteres .primo-aide[data-target="grille-type-critere-detail"]')).toHaveCount(0);
    const cibles = await page.evaluate(() => [...document.querySelectorAll('#conception-grille-criteres .primo-aide')]
        .map((i) => ({ cible: i.dataset.target, existe: !!document.getElementById(i.dataset.target) })));
    expect(cibles.filter((c) => !c.existe)).toEqual([]);
    for (const icone of await page.locator('#conception-grille-criteres .primo-aide:visible').all()) {
        await icone.click();
        await page.evaluate(() => window.accompagnement.fermerPopupPrimo());
    }
    expect(avertissements).toEqual([]);
    expect(erreurs).toEqual([]);
});
