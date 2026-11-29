import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// L'ÉCHELLE DE DÉPART PLACE LA RÉUSSITE À 60 % (décision de Grégoire, 29 nov. 2026, 9 h 34 à 9 h 39 ;
// `plans de travail/RAPPORT-2026-11-29-echelle-de-depart-reussite-60.md`), au navigateur :
//   · un trimestre neuf reçoit « I » de 0 à 59,99 et « D » de 60 à 74,99, valeur 60 ; 59 % donne « I », 60 % donne « D » ;
//   · un trimestre qui a déjà son échelle de départ à 65 la garde après un démarrage : 64 % y donne toujours « I » ;
//   · Conception › Échelles de performance : le texte des deux seuils (accepté par Grégoire à 9 h 38, mot pour mot) paraît
//     en tête du bloc « Seuils de réussite et de maîtrise », sans rien faire déborder, en paysage (1 180 × 820), en
//     portrait (820 × 1 180) et sur téléphone (390 × 844).
// Trimestres FICTIFS. Captures : CAPTURES_REUSSITE_60=<dossier>.
// ⚠ Chromium (`playwright.chromium.config.js`) n'est pas Safari : un vert ici est un indice, pas un verdict iPad.

const CAPTURES = process.env.CAPTURES_REUSSITE_60;
const ID_DEPART = 'ECHELLE_IDME_DEPART';
const TEXTE = 'Le seuil minimal de réussite est de 60 % pour tous les cours. Près de ce seuil, les résultats d\'un·e étudiant·e '
    + 'fluctuent encore : ils montent, redescendent ou plafonnent, ce qui montre que l\'apprentissage est en développement. '
    + 'Le seuil de maîtrise est plus élevé. Il marque le point où la qualité des résultats devient stable d\'une production à '
    + 'l\'autre. C\'est toi qui fixes ce seuil de maîtrise : 75 % est une valeur de départ, que tu peux changer.';

// L'échelle de départ telle qu'elle a été semée du 27 au 28 nov. 2026 : le STOCK d'une personne déjà installée.
const INSTALLEE_A_65 = { id: ID_DEPART, nom: 'Échelle de départ (IDME)', seuilSuffisance: 'D', seuilMaitrise: 'M', verrouille: false, dansBibliotheque: true,
    niveaux: [
        { code: '0', nom: 'Aucun', min: 0, max: 0, valeurCalcul: 0, couleur: 'var(--gris-moyen)' },
        { code: 'I', nom: 'Incomplet', description: 'Préstructurel, unistructurel', niveauSOLO: 'unistructurel', min: 0, max: 64.99, valeurCalcul: 40, couleur: 'var(--niveau-attention-critique)' },
        { code: 'D', nom: 'Développement', description: 'Multistructurel', niveauSOLO: 'multistructurel', min: 65, max: 74.99, valeurCalcul: 65, couleur: 'var(--niveau-attention-modere)' },
        { code: 'M', nom: 'Maîtrise', description: 'Relationnel', niveauSOLO: 'relationnel', min: 75, max: 84.99, valeurCalcul: 75, couleur: 'var(--niveau-attention-minimal)' },
        { code: 'E', nom: 'Étendu', description: 'Abstrait étendu', niveauSOLO: 'abstrait_etendu', min: 85, max: 100, valeurCalcul: 100, couleur: 'var(--niveau-attention-nul)' }
    ] };

/** Un trimestre fictif actif ; `stock` : l'échelle déjà chez la personne, posée AVANT le démarrage qui sème. */
async function ouvrirApp(page, stock) {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForFunction(() => window.dbReady === true, null, { timeout: 20000 });
    await page.evaluate(async (stock) => {
        db.setSync('trimestres', [{ id: 'a2032', nom: 'Automne 2032', actif: true }]);
        db.setSync('trimestreActif', 'a2032');
        db.setSync('backupNePlusRappeler', 'true');
        if (stock) db.setSync('a2032_echellesTemplates', [stock]);   // security-ok: banc, échelle fictive dans un contexte neuf
        await db.flush();
    }, stock || null);
    await page.reload();
    await page.waitForFunction(() => window.dbReady === true, null, { timeout: 20000 });
    await page.waitForFunction(() => !!db.getSync('migration_pratiqueId_to_configurable_id_done', false), null, { timeout: 20000 });
    await page.evaluate(async () => { await assurerEchelleIdmeDeDepart(); await db.flush(); });
}

const echelleDeDepart = (page) => page.evaluate((id) => db.getSync(cle('echellesTemplates'), []).find((e) => e.id === id), ID_DEPART);
const deduire = (page, pourcentages) => page.evaluate(({ id, pourcentages }) => {
    const n = db.getSync(cle('echellesTemplates'), []).find((e) => e.id === id).niveaux;
    return pourcentages.map((p) => window.niveauDuPourcentage(p, n, { sansNiveauZero: true }));
}, { id: ID_DEPART, pourcentages });

test('réussite à 60 % · un trimestre neuf : « I » de 0 à 59,99, « D » de 60 à 74,99 (valeur 60) ; 59 % donne « I », 60 % donne « D »', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await ouvrirApp(page);
    const e = await echelleDeDepart(page);
    expect(e.niveaux.map((n) => [n.code, n.min, n.max, n.valeurCalcul])).toEqual([
        ['0', 0, 0, 0], ['I', 0, 59.99, 40], ['D', 60, 74.99, 60], ['M', 75, 84.99, 75], ['E', 85, 100, 100]]);
    expect([e.seuilSuffisance, e.seuilMaitrise]).toEqual(['D', 'M']);
    expect(await deduire(page, [0, 59, 60, 64, 65, 74, 75])).toEqual(['I', 'I', 'D', 'D', 'D', 'D', 'M']);
    expect(erreurs).toEqual([]);
});

test('réussite à 60 % · une échelle de départ déjà installée à 65 est intacte après un démarrage ; 60 % et 64 % y donnent toujours « I »', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await ouvrirApp(page, INSTALLEE_A_65);
    expect(await echelleDeDepart(page)).toEqual(INSTALLEE_A_65);
    // Un second démarrage complet, et la navigation qui rappelle le semis : toujours intacte.
    await page.reload();
    await page.waitForFunction(() => window.dbReady === true, null, { timeout: 20000 });
    await page.evaluate(async () => { naviguerVers('conception', 'echelle-performance'); await assurerEchelleIdmeDeDepart(); await db.flush(); });
    expect(await echelleDeDepart(page)).toEqual(INSTALLEE_A_65);
    expect(await deduire(page, [59, 60, 64, 65, 75])).toEqual(['I', 'I', 'I', 'D', 'M']);
    expect(erreurs).toEqual([]);
});

for (const [nom, viewport] of [['paysage', { width: 1180, height: 820 }], ['portrait', { width: 820, height: 1180 }], ['téléphone', { width: 390, height: 844 }]]) {
    test(`réussite à 60 % · le texte des deux seuils, en tête de leur bloc, sans débordement (${nom})`, async ({ page }) => {
        await page.setViewportSize(viewport);
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        await ouvrirApp(page);
        await page.evaluate(async (id) => { naviguerVers('conception', 'echelle-performance'); await chargerEchellePourModif(id); }, ID_DEPART);
        const bloc = page.locator('.echelle-reperes-grille').locator('..');
        const texte = bloc.locator('[data-role="texte-seuils-echelle"]');
        await texte.scrollIntoViewIfNeeded();
        await expect(texte).toBeVisible();
        await expect(texte).toHaveText(TEXTE);
        // Sous le titre, avant le paragraphe qui était déjà là, avant les deux menus.
        expect(await bloc.evaluate((b) => [...b.children].map((c) => c.tagName + (c.dataset.role ? ':' + c.dataset.role : '') + (c.className.includes('echelle-reperes-grille') ? ':menus' : ''))))
            .toEqual(['H4', 'P:texte-seuils-echelle', 'P', 'DIV:menus']);
        // Rien ne déborde : ni le paragraphe hors de son bloc, ni le bloc, ni la page.
        expect(await texte.evaluate((p) => p.getBoundingClientRect().right - p.parentElement.getBoundingClientRect().right)).toBeLessThanOrEqual(0.5);
        expect(await bloc.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
        // Le réglage fonctionne toujours sous le texte : poser le seuil de maîtrise sur E, puis le remettre sur M.
        await bloc.locator('select[data-champ="seuilMaitrise"]').selectOption('E');
        await expect.poll(async () => (await echelleDeDepart(page)).seuilMaitrise).toBe('E');
        await expect(page.locator('[data-role="texte-seuils-echelle"]')).toHaveText(TEXTE);   // le bloc est redessiné, le texte y est encore
        if (CAPTURES) {
            for (const mode of ['sombre', 'clair']) {
                await page.evaluate((m) => document.body.classList.toggle('mode-clair', m === 'clair'), mode);
                const b = page.locator('.echelle-reperes-grille').locator('..');
                await b.scrollIntoViewIfNeeded();
                await b.screenshot({ path: path.join(CAPTURES, `texte-seuils-${viewport.width}x${viewport.height}-${mode}.png`) });
            }
        }
        expect(erreurs).toEqual([]);
    });
}

// Second amendement du 29 nov. 2026 (regard de Grégoire sur l'iPad, 13 h 14 à 13 h 31) : une seule icône « i » sur l'écran
// des échelles, une seule fenêtre, « Les échelles de performance », avec ses trois textes dans l'ordre.
test('réussite à 60 % · Conception › Échelles : une seule icône d\'aide, une seule fenêtre, ses trois textes dans l\'ordre', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await ouvrirApp(page);
    await page.evaluate(() => naviguerVers('conception', 'echelle-performance'));
    const entete = page.locator('#conception-echelle-performance h2').first();
    await expect(entete.locator('.icone-info-aide')).toHaveCount(1);
    await expect(page.locator('#note-echelle')).toHaveCount(0);
    await entete.locator('.btn-aide-contextuelle').click();
    const fenetre = page.locator('.aide-lien-voir-aussi').first().locator('xpath=ancestor::*[contains(., "Les échelles de performance")][1]');
    await expect(fenetre).toBeVisible();
    const texte = (await fenetre.innerText()).replace(/\s+/g, ' ');
    const rangs = ['Les échelles de performance', 'Une échelle de performance définit les niveaux que tu attribues quand tu évalues un critère.',
        'Incomplet (moins de 60 %)', 'Tu peux modifier cette échelle de départ ou créer tes propres échelles.',
        'Modifier une échelle déjà utilisée dans des évaluations peut changer des notes déjà calculées. Pour essayer d\'autres niveaux, crée plutôt une nouvelle échelle.',
        'Une échelle à quatre niveaux peut faciliter tes premières évaluations : elle donne des repères clairs, sans nuances difficiles à distinguer.',
        'Voir aussi'].map((t) => texte.indexOf(t));
    expect(rangs.every((r) => r >= 0), JSON.stringify(rangs) + ' ' + texte).toBe(true);
    expect(rangs).toEqual([...rangs].sort((a, b) => a - b));
    expect(texte).not.toMatch(/prédéfinies|Pourcentage \(5|Lettres \(5|exemplaire|Note optionnelle|Conseil/);
    expect(erreurs).toEqual([]);
});
