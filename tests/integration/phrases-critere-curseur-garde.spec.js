import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// PASSER D'UNE PHRASE À L'AUTRE SANS PERDRE LE CURSEUR (24 déc. 2026 ; trouvé par le lot E de la 1.300 en cherchant #1365).
// Dans l'atelier d'un critère algorithmique, quitter une phrase modifiée fait partir son `change` : le critère s'écrit,
// puis se redessine en entier. La phrase qu'on venait de toucher était remplacée par une neuve : le curseur retombait sur
// la page (`document.activeElement` = `body`), et la frappe partait dans le vide. Il fallait toucher une seconde fois.
// De vrais clics et de vraies frappes, sur une grille enregistrée (redessin après l'écriture) et sur une grille pas encore
// enregistrée (redessin dans le `focusout` même). Données fictives.
//
// BREAK-TEST (24 déc. 2026, arbre restauré ensuite) : `_rendreLaZoneEnCours` rendue muette → les deux essais rougissent
// (le focus est sur `body`, « XYZ » n'est écrit nulle part).

const CRITERE = { id: 'CM', nom: 'Langue écrite', type: 'algorithmique', ponderation: 20, nomsAttendus: true, codesSousCriteresSeulement: true,
    noms: { erreurs: { singulier: 'erreur', pluriel: 'erreurs' }, mots: { singulier: 'mot', pluriel: 'mots' } },
    sousCriteres: ['Syntaxe', 'Ponctuation', 'Lexique'].map((nom, i) => ({ id: 's' + (i + 1), code: String(i + 1), nom, ponderation: 1 })),
    modeleFormule: 'penalite_normalisee', paramsFormule: { facteurNormalisation: 500 }, modeleProjection: 'aucune', paramsProjection: {} };

async function ouvrir(page) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('dialog', (d) => { erreurs.push('DIALOGUE : ' + d.message()); d.dismiss().catch(() => {}); });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && window.atelierAlgo && window.composeurBadges, null, { timeout: 20000 });
    await page.evaluate(async (critere) => {
        db.setSync('trimestres', [{ id: 'a2026', nom: 'Automne 2026', annee: 2026, session: 'A', actif: true }]);
        db.setSync('trimestreActif', 'a2026');
        db.setSync('backupNePlusRappeler', 'true');
        await db.set(cle('grillesTemplates'), [{ id: 'GM', nom: 'Rédaction fictive', dansBibliotheque: true, criteres: [critere] }]);   // security-ok: fixture littérale du banc
        window.afficherSection('conception');
        window.afficherSousSection('conception-grille-criteres');
    }, CRITERE);
    return erreurs;
}
const atelier = (page) => page.locator('#listeCriteres .gabarit-algo').first();
const vue = (page, cleEnonce) => atelier(page).locator(`textarea[data-enonce-cle="${cleEnonce}"]`).locator('xpath=following-sibling::*[1]');
const ouvrirEtape = async (page, e) => {
    await atelier(page).locator(`.atelier-algo-chaine .bc-etape[data-etape="${e}"]`).evaluate((el) => el.click());
    await expect(atelier(page).locator(`.atelier-algo-etape[data-etape="${e}"]`)).toHaveAttribute('data-ouverte', '');
};
const zoneAuFocus = (page) => page.evaluate(() => {
    const v = document.activeElement && document.activeElement.closest ? document.activeElement.closest('.composeur-badges') : null;
    return v && v._composeurTextarea ? v._composeurTextarea.dataset.enonceCle : document.activeElement.tagName;
});

/** Le geste d'une personne : modifier le décompte, toucher la priorité, taper aussitôt, puis toucher ailleurs. */
async function deLUneALAutre(page) {
    await ouvrirEtape(page, 'eleve');
    await expect(vue(page, 'decompte')).toBeVisible();
    await expect(vue(page, 'priorite')).toBeVisible();
    await vue(page, 'decompte').click();
    await page.keyboard.type(' abc');
    await vue(page, 'priorite').click();
    await page.keyboard.type('XYZ', { delay: 40 });   // le redessin tombe pendant cette frappe (40 à 90 ms après le toucher)
    // Le curseur est resté dans la phrase touchée, et rien de la frappe n'est perdu.
    await expect.poll(() => zoneAuFocus(page)).toBe('priorite');
    await expect(vue(page, 'priorite')).toContainText('XYZ');
    await page.keyboard.type('W');
    await expect(vue(page, 'priorite')).toContainText('W');
    expect(await vue(page, 'priorite').evaluate((v) => v.textContent.replace(/[^WXYZ]/g, '')), 'les quatre lettres, une fois chacune').toHaveLength(4);
}

test('grille enregistrée : après une phrase modifiée, la phrase touchée garde le curseur et la frappe ; les deux s’enregistrent', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await page.evaluate(() => window.chargerGrillePourModif('GM'));
    await deLUneALAutre(page);
    await page.locator('#listeCriteres').click({ position: { x: 3, y: 3 } });   // ailleurs : la priorité part à son tour
    const enonces = () => page.evaluate(async () => (await db.get(cle('grillesTemplates')))[0].criteres[0].enonces || {});
    await expect.poll(async () => (await enonces()).decompte || '').toContain('abc');
    await expect.poll(async () => ((await enonces()).priorite || '').replace(/[^WXYZ]/g, '').length).toBe(4);
    expect(erreurs).toEqual([]);
});

test('grille pas encore enregistrée : même geste, le curseur reste dans la phrase touchée', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await page.evaluate(async (critere) => {
        await creerNouvelleGrille();
        window.tempCriteres = [JSON.parse(JSON.stringify(critere))];
        afficherCriteresTemp();
    }, CRITERE);
    await expect(atelier(page)).toBeVisible();
    await deLUneALAutre(page);
    await page.locator('#listeCriteres').click({ position: { x: 3, y: 3 } });
    await expect.poll(() => page.evaluate(() => ((window.tempCriteres[0].enonces || {}).priorite || '').replace(/[^WXYZ]/g, '').length)).toBe(4);
    expect(await page.evaluate(() => (window.tempCriteres[0].enonces || {}).decompte || '')).toContain('abc');
    expect(erreurs).toEqual([]);
});
