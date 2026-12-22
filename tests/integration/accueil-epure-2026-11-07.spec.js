import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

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
//   · pied de page à deux moitiés symétriques, logos à la même hauteur.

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
test('« À propos » : repliable et ouvert, sans devise, quatre intertitres, deux liens ; « Par où commencer ? » en bas et ses trois vrais boutons', async ({ page }) => {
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
            boutons: [...haut.querySelectorAll('.accueil-porte button')].map((e) => [e.tagName, e.textContent.trim(), e.className.includes('btn')]),
            portesApres: !!(b.compareDocumentPosition(document.querySelector('.accueil-porte')) & Node.DOCUMENT_POSITION_FOLLOWING),
            portesDansLaCarte: !!b.querySelector('.accueil-porte'),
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
    expect(lu.liens).toEqual(['Assistance', 'Guides pédagogiques']);   // 8 déc. 2026 : la communauté de pratique est retirée (renommée cet hiver)
    expect(lu.label).toEqual(['Par où commencer ?']);
    expect(lu.boutons).toEqual([['BUTTON', 'Commencer', true], ['BUTTON', 'Commencer', true], ['BUTTON', 'Explorer', true]]);
    // ↻ 8 déc. 2026, 19 h 13 (Grégoire) : les trois métiers au bas de la page, sous « À propos », hors de la carte qui se replie.
    expect(lu.portesApres, 'les portes après « À propos »').toBe(true);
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
        hote.innerHTML = window.genererBanniereBienvenue({ quatreColonnes: true, portes: false, id: 'vs-apropos', classe: 'vs-apropos' });
        const b = hote.firstElementChild;
        return { replie: b.classList.contains('est-replie'), corps: b.querySelector('.banniere-bienvenue-toggle').getAttribute('aria-controls'), portes: !!b.querySelector('.accueil-porte') };
    });
    expect(vs).toEqual({ replie: true, corps: 'vs-apropos-corps', portes: false });
    await bouton.click();
    await expect(page.locator('#banniere-bienvenue')).not.toHaveClass(/est-replie/);
    expect(await page.evaluate(() => window.obtenirPreference('banniereAccueilRepliee'))).toBe(false);
});

test('avec un trimestre, « Par où commencer ? » reste au bas de la page, visible même « À propos » replié', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    await poserUnTrimestre(page);
    const apres = await page.evaluate(() => !!(document.getElementById('auj-racine').compareDocumentPosition(document.querySelector('.accueil-porte')) & Node.DOCUMENT_POSITION_FOLLOWING));
    expect(apres).toBe(true);
    await page.locator('#banniere-bienvenue .banniere-bienvenue-toggle').click();
    await expect(page.locator('.accueil-portes-bas .accueil-porte').first()).toBeVisible();
});

test('plus d\'« Utilitaires » ni d\'« Aide » : ni case « Données démo » ni case « Assistance »', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    const lu = await page.evaluate(() => ({
        labels: [...document.querySelectorAll('#accueil-contenu .accueil-section-label')].map((e) => e.textContent.trim()),
        cases: document.querySelectorAll('#accueil-contenu input[type="checkbox"]').length,
        texte: document.getElementById('accueil-contenu').textContent
    }));
    expect(lu.labels).toEqual(['Par où commencer ?']);
    expect(lu.cases).toBe(0);
    expect(lu.texte).not.toContain('Ton codex');
    expect(lu.texte).not.toContain('Données démo');
});

test('« Explorer » entre dans la démo ; « Quitter la démo », dans le bandeau, en sort', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    await page.getByRole('button', { name: 'Explorer', exact: true }).click();
    await page.waitForFunction(() => window.estEnModeDemo() && window.dbReady === true && window.demarrageTermine === true, null, { timeout: 30000 });
    await expect(page.locator('#bandeau-demo')).toBeVisible();
    // ↻ 30 nov. 2026 : la première entrée montre la bulle « Tu es dans la démo » (jugée par entree-demo-2026-11-30), qui ne
    // bloque rien : « Quitter la démo » se touche avec elle à l'écran, et elle part avec la démo.
    await expect(page.locator('#parcours-bulle')).toBeVisible();
    await page.locator('#bandeau-demo').getByRole('button', { name: 'Quitter la démo' }).click();
    await page.waitForFunction(() => !window.estEnModeDemo(), null, { timeout: 30000 });
    await expect(page.locator('#parcours-bulle')).toHaveCount(0);
});

// ↻ 8 déc. 2026 : les neuf tâches deviennent huit outils, en deux rangées de quatre dans l'ordre du trimestre ; chaque
// outil a un titre (un nom), une phrase et un bouton (un verbe) qui mène où il le dit.
const OUTILS_ATTENDUS = [
    ['Préparation', 'Préparer mon cours'],
    ['Listes', 'Voir mes listes'],
    ['Pratique de notation', 'Régler ma pratique'],
    ['Travaux', 'Importer des travaux'],
    ['Évaluations', 'Annoter et évaluer'],
    ['Suivi du groupe', 'Observer mon groupe'],
    ['Suivi individuel', 'Consulter un profil'],
    ['Résultats', 'Voir mes résultats']
];

test('huit outils : deux rangées de quatre à 1180, deux colonnes à 390 ; icônes d’une seule couleur', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    const lire = () => page.evaluate(() => {
        const cartes = [...document.querySelectorAll('.auj-outil')];
        return {
            cartes: cartes.map((c) => [c.querySelector('.auj-outil-titre').textContent.trim(), c.querySelector('button').textContent.trim()]),
            colonnes: new Set(cartes.map((c) => Math.round(c.getBoundingClientRect().left))).size,
            icones: [...new Set(cartes.map((c) => getComputedStyle(c.querySelector('.accueil-icone-mask')).backgroundColor))]
        };
    });
    const l1180 = await lire();
    expect(l1180.cartes).toEqual(OUTILS_ATTENDUS);
    expect(l1180.colonnes).toBe(4);
    expect(l1180.icones, 'une seule couleur d\'icône').toHaveLength(1);
    await page.setViewportSize({ width: 390, height: 844 });
    expect((await lire()).colonnes).toBe(2);
});

const DESTINATIONS = [
    ['Préparer mon cours', 'conception-carte'],
    ['Importer des travaux', 'evaluations-importer'],
    ['Annoter et évaluer', 'evaluations-annoter'],
    ['Observer mon groupe', 'suivi-groupe'],
    ['Consulter un profil', 'suivi-profil'],
    ['Voir mes résultats', 'evaluations-tableau']
];

test('chaque outil mène où il le dit', async ({ page }) => {
    test.setTimeout(90000);
    await ouvrirAccueilVide(page, 1180);
    // ↻ 21 déc. 2026 (Grégoire) : dès qu'un groupe existe, la carte « Captation » prend la place de « Listes » (jugée par
    // vue-de-captation.spec.js). « Voir mes listes » se juge donc ici, AVANT la démo, sur l'application sans groupe.
    await page.locator('.auj-outil button', { hasText: 'Voir mes listes' }).click();
    await page.waitForFunction(() => { const el = document.getElementById('calendrier-trimestre'); return el && el.classList.contains('active'); }, null, { timeout: 5000 });
    await page.evaluate(() => window.activerModeDemo());
    await page.waitForFunction(() => window.estEnModeDemo() && window.dbReady === true && window.demarrageTermine === true, null, { timeout: 30000 });
    await page.evaluate(() => { window.afficherSection('accueil'); window.afficherAccueil(); });
    await expect(page.locator('.auj-outil button', { hasText: 'Voir mes listes' })).toHaveCount(0);
    await expect(page.locator('.auj-outil button', { hasText: 'Ouvrir la captation' })).toHaveCount(1);
    for (const [bouton, sousSection] of DESTINATIONS) {
        await page.evaluate(() => { window.afficherSection('accueil'); window.afficherAccueil(); });
        await page.locator('.auj-outil button', { hasText: bouton }).click();
        await page.waitForFunction((id) => {
            const el = document.getElementById(id);
            return el && el.classList.contains('active');
        }, sousSection, { timeout: 5000 });
    }
});

test('« Régler ma pratique » mène à Conception › Pratiques et y ouvre l\'assistant ; le fermer laisse sur cette page', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    await page.locator('.auj-outil button', { hasText: 'Régler ma pratique' }).click();
    await page.waitForFunction(() => document.getElementById('conception-pratiques-notation').classList.contains('active'), null, { timeout: 5000 });
    const fenetre = page.locator('.modal-overlay.actif').first();
    await expect(fenetre).toBeVisible();
    await page.evaluate(() => window.fermerWizardV2());   // le geste de son bouton de fermeture
    await expect(fenetre).toBeHidden();
    expect(await page.evaluate(() => document.getElementById('conception-pratiques-notation').classList.contains('active'))).toBe(true);
    expect(await page.evaluate(() => document.getElementById('section-accueil').classList.contains('active'))).toBe(false);
});

test('pied de page : deux moitiés symétriques autour d\'un filet, logos à la même hauteur ; « Nouveautés » ouvre les nouveautés', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    const g = await page.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        const app = r('.accueil-pied-application'), cn = r('.accueil-pied-codex-numeris');
        // 8 déc. 2026 : le logo Luciole a deux versions (claire, sombre), une seule affichée ; on lit les logos visibles.
        const logos = [...document.querySelectorAll('.accueil-pied-logo')].map((i) => i.getBoundingClientRect()).filter((l) => l.height > 0);
        return {
            gauche: app.width, droite: cn.width,
            filet: getComputedStyle(document.querySelector('.accueil-pied-application')).borderRightWidth,
            logos: logos.map((l) => Math.round(l.height)),
            logosAlignes: Math.abs((logos[0].top + logos[0].height / 2) - (logos[1].top + logos[1].height / 2)),
            version: document.querySelector('.accueil-pied-version').textContent.trim(),
            blogue: document.querySelector('.accueil-pied-codex-numeris a.accueil-pied-lien').textContent.trim()
        };
    });
    expect(Math.abs(g.gauche - g.droite)).toBeLessThanOrEqual(1);
    expect(g.filet).toBe('1px');
    expect(g.logos).toEqual([46, 46]);   // le logo Luciole, celui de l'en-tête (8 déc. 2026), à la hauteur de Codex Numeris
    expect(g.logosAlignes).toBeLessThanOrEqual(1);
    expect(g.version).toMatch(/^Bêta publique \d+\.\d+\.\d+ · build \d{4}-\d{4}$/);   // le build à côté (11 nov. 2026)
    expect(g.blogue).toBe('Le blog : codexnumeris.org (s’ouvre dans un nouvel onglet)');
    await page.getByRole('button', { name: /^Nouveautés/ }).click();
    await expect(page.locator('#modal-nouveautes, .modal-overlay.actif').first()).toBeVisible();
});

// ↻ Lot « Les deux parcours » (8 nov. 2026) : la visite et sa bulle « Bienvenue » sont retirées ; le lien
// « Assistance » ouvre le panneau des parcours (le détail : parcours-1-et-2-2026-11-08.spec.js).
test('le lien « Assistance » d’« À propos » ouvre le panneau des parcours', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    await page.locator('#banniere-bienvenue').getByRole('button', { name: 'Assistance', exact: true }).click();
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
