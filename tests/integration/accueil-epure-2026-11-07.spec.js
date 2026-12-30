import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { jugerLePied } from './harness/pied-de-page-de-banc.js';

// =======================================================================
// « L'ACCUEIL ÉPURÉ » — 7 NOVEMBRE 2026 (consigne de Grégoire, esquisse 64)
// =======================================================================
// plans de travail/CONSIGNE-LOT-2026-11-07-accueil-epure.md. Ce banc juge la géométrie et les
// gestes que la consigne fixe ; l'apparence se juge sur capture (CAPTURES_ACCUEIL=<dossier>).
//   · « À propos » : ouvert tant qu'aucun trimestre n'existe, puis le choix retenu ; la devise,
//     les quatre intertitres dans l'ordre, trois liens texte, « Par où commencer ? » et ses trois
//     vrais boutons ;
//   · plus d'« Utilitaires » ni d'« Aide », plus de case « Données démo » ni « Assistance » ;
//   · neuf tâches, trois colonnes tant qu'une carte garde 260 px, chacune dit où elle mène, et
//     y mène ; icônes d'une seule couleur, celle des liens ;
//   · pied de page centré (`harness/pied-de-page-de-banc.js`).

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

async function ouvrirAccueilVide(page, largeur, { clair = false, hauteur = 900 } = {}) {
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.setViewportSize({ width: largeur, height: hauteur });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async () => {
        localStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => {
            const req = indexedDB.deleteDatabase('LaboCodexDB');
            req.onsuccess = req.onerror = req.onblocked = () => res();
            setTimeout(res, 1500);
        });
    });
    await page.reload();
    await attendreApplication(page);
    await page.evaluate((clair) => {
        document.body.classList.toggle('mode-clair', clair);
        window.afficherSection('accueil');
        window.afficherAccueil();
        window.scrollTo(0, 0);
    }, clair);
}

/** Un trimestre fictif, écrit dans le stockage du banc : « À propos » peut alors garder un choix. */
async function poserUnTrimestre(page) {
    await page.evaluate(() => {
        db.setSync('trimestres', [{ id: 'a2026', nom: 'Automne 2026', session: 'A', annee: 2026 }]);
        window.afficherAccueil();
    });
}

// ↻ 8 déc. 2026 (« Aujourd'hui et tes outils », décision de Grégoire) : « Par où commencer ? » monte en haut tant qu'aucun
// trimestre n'existe ; « À propos » descend au bas de l'accueil, en quatre colonnes, sans boîte.
// ↻ 8 déc. 2026, 19 h 02 (Grégoire) : repliable, ouvert la première fois ; la devise part (elle est dans le logo).
test('« À propos » : repliable et ouvert, sans devise, quatre intertitres, deux liens ; les deux premiers liens en bas', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    const lu = await page.evaluate(() => {
        const b = document.getElementById('banniere-bienvenue');
        const haut = document.getElementById('accueil-contenu');
        const txt = (racine, sel) => [...racine.querySelectorAll(sel)].map((e) => e.textContent.replace(/\s+/g, ' ').trim());
        return {
            repliable: !!b.querySelector('h2 > .banniere-bienvenue-toggle[aria-expanded="true"]'),
            ouvert: !b.classList.contains('est-replie'),
            devise: txt(b, '.apropos-devise'),
            intertitres: txt(b, '.apropos-intertitre'),
            liens: txt(b, '.apropos-lien'),
            label: txt(haut, '.accueil-section-label'),
            boutons: txt(haut, '.accueil-premiers-liens button'),
            portesApres: !!(b.compareDocumentPosition(document.querySelector('.accueil-premiers-liens')) & Node.DOCUMENT_POSITION_FOLLOWING),
            portesDansLaCarte: !!b.querySelector('.accueil-premiers-liens'),
            aproposApres: !!(document.getElementById('auj-racine').compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING),
            corps: b.textContent
        };
    });
    expect(lu.repliable, 'un bouton dans le titre').toBe(true);
    expect(lu.ouvert, 'ouvert la première fois').toBe(true);
    expect(lu.devise).toEqual([]);
    expect(lu.corps).not.toContain('Suivre l’apprentissage');
    expect(lu.intertitres).toEqual(['Ce que fait l’application', 'Une intelligence 100 % biologique : la tienne', 'Un outil indépendant et gratuit', 'Un accès sécuritaire', 'Besoin d’un coup de main ?', 'Une communauté de pratique']);   // 8 déc. 2026 ; ↻ 1.274.0 : les deux de l'aide (1.273.3)
    expect(lu.corps).not.toContain('Bienvenue dans Labo Codex');
    expect(lu.liens).toEqual(['Parcours assistés', 'Guides pédagogiques']);   // 8 déc. 2026 : la communauté de pratique est retirée (renommée cet hiver)
    // ↻ 30 déc. 2026 (Grégoire) : les trois colonnes « Par où commencer ? » deviennent une ligne de deux liens.
    expect(lu.label).toEqual([]);
    expect(lu.boutons).toEqual(['Tu offres un service d’aide ?', 'Explorer la démo']);
    // ↻ 8 déc. 2026, 19 h 13 (Grégoire) : au bas de la page, sous « À propos », hors de la carte qui se replie.
    expect(lu.portesApres, 'les liens après « À propos »').toBe(true);
    expect(lu.portesDansLaCarte, 'hors de la carte').toBe(false);
    expect(lu.aproposApres, '« À propos » après « Aujourd’hui »').toBe(true);

    // Quatre colonnes à 1180, deux sous 1024, une sous 820.
    const colonnes = async () => page.evaluate(() => getComputedStyle(document.querySelector('.apropos-colonnes')).gridTemplateColumns.split(' ').length);
    expect(await colonnes()).toBe(4);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await colonnes()).toBe(1);
});

// 8 déc. 2026, 19 h 02 (Grégoire) : « À propos » garde le choix de la personne, et ce choix vaut pour les trois vues.
test('« À propos » se replie, garde ce choix au retour et le partage avec la vue simple', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    await poserUnTrimestre(page);
    const bouton = page.locator('#banniere-bienvenue .banniere-bienvenue-toggle');
    await expect(page.locator('#banniere-bienvenue')).not.toHaveClass(/est-replie/);
    await bouton.click();
    await expect(page.locator('#banniere-bienvenue')).toHaveClass(/est-replie/);
    await expect(bouton).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#banniere-bienvenue .apropos-colonnes')).toHaveCount(2);   // ↻ 1.274.0 : deux rangées depuis la 1.273.3
    for (const rangee of await page.locator('#banniere-bienvenue .apropos-colonnes').all()) await expect(rangee).toBeHidden();
    expect(await page.evaluate(() => window.obtenirPreference('banniereAccueilRepliee'))).toBe(true);
    await page.evaluate(() => window.afficherAccueil());
    await expect(page.locator('#banniere-bienvenue'), 'replié au retour').toHaveClass(/est-replie/);
    // La vue simple lit la même source et le même choix.
    const vs = await page.evaluate(() => {
        const hote = document.createElement('div');
        hote.innerHTML = window.genererBanniereBienvenue({ quatreColonnes: true, id: 'vs-apropos', classe: 'vs-apropos' });
        const b = hote.firstElementChild;
        return { replie: b.classList.contains('est-replie'), corps: b.querySelector('.banniere-bienvenue-toggle').getAttribute('aria-controls'), portes: !!b.querySelector('.accueil-premiers-liens') };
    });
    expect(vs).toEqual({ replie: true, corps: 'vs-apropos-corps', portes: false });
    await bouton.click();
    await expect(page.locator('#banniere-bienvenue')).not.toHaveClass(/est-replie/);
    expect(await page.evaluate(() => window.obtenirPreference('banniereAccueilRepliee'))).toBe(false);
});

test('les premiers liens restent avec un trimestre sans groupe, reviennent après la démo et partent avec le premier groupe', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    await poserUnTrimestre(page);
    const liens = page.locator('.accueil-premiers-liens');
    await page.locator('#banniere-bienvenue .banniere-bienvenue-toggle').click();
    await expect(liens, 'visibles même « À propos » replié').toBeVisible();
    for (const lien of await liens.locator('button').all()) expect((await lien.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await liens.getByRole('button', { name: 'Explorer la démo' }).click();
    await page.waitForFunction(() => window.estEnModeDemo() && window.demarrageTermine === true, null, { timeout: 30000 });
    await page.evaluate(() => window.afficherSection('accueil'));   // la démo s'ouvre dans Suivi
    await expect(liens, 'la démo a ses groupes').toHaveCount(0);
    await page.locator('#bandeau-demo').getByRole('button', { name: 'Quitter la démo' }).click();
    await page.waitForFunction(() => !window.estEnModeDemo(), null, { timeout: 30000 });
    await page.evaluate(() => { window.afficherSection('accueil'); window.afficherAccueil(); });
    await expect(liens, 'la démo quittée ne compte pas').toHaveCount(1);
    await page.evaluate(() => { db.setSync('a2026_groupesCours', [{ id: 'GC-FICTIF', nom: '00001' }]); window.afficherAccueil(); });
    await expect(liens).toHaveCount(0);
});

test('plus d\'« Utilitaires » ni d\'« Aide » : ni case « Données démo » ni case « Assistance »', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    const lu = await page.evaluate(() => ({
        labels: [...document.querySelectorAll('#accueil-contenu .accueil-section-label')].map((e) => e.textContent.trim()),
        cases: document.querySelectorAll('#accueil-contenu input[type="checkbox"]').length,
        texte: document.getElementById('accueil-contenu').textContent
    }));
    expect(lu.labels).toEqual([]);
    expect(lu.cases).toBe(0);
    expect(lu.texte).not.toContain('Ton codex');
    expect(lu.texte).not.toContain('Données démo');
});

test('« Explorer la démo » entre dans la démo ; « Quitter la démo », dans le bandeau, en sort', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    await page.locator('.accueil-premiers-liens').getByRole('button', { name: 'Explorer la démo' }).click();
    await page.waitForFunction(() => window.estEnModeDemo() && window.dbReady === true && window.demarrageTermine === true, null, { timeout: 30000 });
    await expect(page.locator('#bandeau-demo')).toBeVisible();
    // ↻ 30 nov. 2026 : la première entrée montre la bulle « Tu es dans la démo » (jugée par entree-demo-2026-11-30), qui ne
    // bloque rien : « Quitter la démo » se touche avec elle à l'écran, et elle part avec la démo.
    await expect(page.locator('#parcours-bulle')).toBeVisible();
    await page.locator('#bandeau-demo').getByRole('button', { name: 'Quitter la démo' }).click();
    await page.waitForFunction(() => !window.estEnModeDemo(), null, { timeout: 30000 });
    await expect(page.locator('#parcours-bulle')).toHaveCount(0);
});

// ↻ 8 déc. 2026 : les neuf tâches deviennent huit outils, en deux rangées de quatre dans l'ordre du trimestre.
// ↻ 27 déc. 2026 (« Tes outils », à composer soi-même, visé pour la 1.307) : les huit outils deviennent des cartes-raccourcis
// qu'on choisit ; toute la carte est le bouton, sous le nom de son onglet, et « Pratiques » n'ouvre plus l'assistant
// (décision 4 de la consigne). Les trois essais d'ici (les huit outils, leurs destinations, « Régler ma pratique ») ont
// leur suite dans accueil-tes-outils-2026-12-27.spec.js, qui garde la vérification de CHAQUE destination.

// ↻ 29 déc. 2026 (#1354) : le pied est centré depuis le 13 déc. ; à 820 et 390 px, `pied-de-page-et-assistance-2026-11-10`.
test('pied de page : la version, « Nouveautés » qui s\'ouvre, le logo de Codex Numeris et sa devise, centrés', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    await jugerLePied(page, '1180 px');
});

// ↻ Lot « Les deux parcours » (8 nov. 2026) : la visite et sa bulle « Bienvenue » sont retirées ; le lien
// « Parcours assistés » ouvre le panneau des parcours (le détail : parcours-1-et-2-2026-11-08.spec.js).
test('le lien « Parcours assistés » d’« À propos » ouvre le panneau des parcours', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    await page.locator('#banniere-bienvenue').getByRole('button', { name: 'Parcours assistés', exact: true }).click();
    await expect(page.locator('#panneau-assistance')).toBeVisible();
});

// 8 déc. 2026 (Grégoire) : la communauté de pratique « Labo Codex » sera renommée cet hiver. Le bouton « CoP » de l'en-tête
// et l'ancien paragraphe partent ; « À propos » n'y renvoie plus que par un lien dans le texte de l'aide (« intéresse »).
test('la communauté de pratique : un seul lien, « intéresse » dans l\'aide ; plus rien dans l\'en-tête', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    const liens = page.locator('a[href*="cop-labocodex"]');
    await expect(liens).toHaveCount(1);
    await expect(liens).toHaveText(/^intéresse/);
    expect(await liens.evaluate((a) => !!a.closest('#banniere-bienvenue .apropos-aide'))).toBe(true);
    await expect(liens).toHaveAttribute('rel', 'noopener noreferrer');
});

// ─── Captures pour Grégoire (CAPTURES_ACCUEIL=<dossier>) ─────────────────────────────────────
const CAPTURES = process.env.CAPTURES_ACCUEIL;

for (const largeur of [1180, 820, 390]) {
    for (const clair of [false, true]) {
        test(`captures · ${largeur} px, ${clair ? 'clair' : 'sombre'} : « À propos » ouvert, puis replié`, async ({ page }) => {
            test.skip(!CAPTURES, 'CAPTURES_ACCUEIL non défini');
            const theme = clair ? 'clair' : 'sombre';
            await ouvrirAccueilVide(page, largeur, { clair, hauteur: largeur === 390 ? 844 : 900 });
            await page.screenshot({ path: path.join(CAPTURES, `accueil-${largeur}-${theme}-ouvert.png`), fullPage: true });
            await poserUnTrimestre(page);
            await page.evaluate(() => { if (!document.getElementById('banniere-bienvenue').classList.contains('est-replie')) window.basculerBanniereBienvenue(); window.scrollTo(0, 0); });
            await page.screenshot({ path: path.join(CAPTURES, `accueil-${largeur}-${theme}-replie.png`), fullPage: true });
            if (largeur === 1180) {
                await page.locator('.accueil-pied').screenshot({ path: path.join(CAPTURES, `accueil-pied-1180-${theme}.png`) });
            }
        });
    }
}
