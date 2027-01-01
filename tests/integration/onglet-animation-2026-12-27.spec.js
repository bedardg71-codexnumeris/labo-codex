import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// L'ONGLET « ANIMATION » (27 déc. 2026, décisions de Grégoire de 18 h 34 à 19 h 11, feu vert à 19 h 33) — DANS LA VRAIE PAGE,
// PAR LE GESTE. Consigne : `plans de travail/RAPPORT-2026-12-27-onglet-animation.md` en rend compte.
//
//   1. un toucher sur « Animation » montre le tableau blanc ; les quatre sous-onglets, dans l'ordre ; sans document,
//      l'ouverture n'écrit rien ;
//   2. document ouvert, aller à Équipes puis revenir : l'annotation est éteinte, puis le document est retrouvé ;
//      le document ouvert tient dans la fenêtre à 1180 et à 820 px ;
//   3. la barre ne chevauche ni le logo ni le Codex à 820, 1024 et 1180 px ;
//   4. le thème se change depuis le menu dans la vue étendue, la vue simple et la vue des services ;
//   5. une carte d'accueil rangée sous l'ancien nom `labo-animation` devient « Tableau blanc », sans que l'ouverture
//      de l'accueil réécrive ce qui est rangé ;
//   6. sous 780 px, « Animation » est dans la liste des sections ;
//   7. « Cheminement » est le dernier sous-onglet de Suivi (↻ 1er janv. 2027), et son identifiant n'a pas changé.
//
// CAPTURES_ANIMATION=<dossier> écrit les captures pour Grégoire (1180 et 820 px, clair et sombre, menu ouvert compris).
// ⚠ Le fichier ouvert reste en mémoire : WebKit sous Linux ne range pas de Blob en base depuis file://.

const CAPTURES = process.env.CAPTURES_ANIMATION;

async function ouvrir(page, largeur, hauteur, { demo = true } = {}) {
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.setViewportSize({ width: largeur, height: hauteur });
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    if (demo) {
        await page.evaluate(async () => {
            if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
            await window.activerModeDemo();
            await new Promise((r) => setTimeout(r, 1500));
        });
    }
}

const barre = (page) => page.locator('.entete .navigation-principale:not(.navigation-vue-ortho)');
const ongletAnimation = (page) => barre(page).locator('button[data-onglet="animation"]');
const sousOnglet = (page, nom) => page.locator(`#sous-navigation button[data-sous-onglet="animation-${nom}"]`);
const ouvrirMenu = async (page) => { await page.locator('#entete-menu-bouton').click(); await expect(page.locator('#entete-menu-panneau')).toBeVisible(); };

/** Ouvre une image blanche dans le tableau blanc par « + Ouvrir » ; les Blob restent en mémoire. */
async function ouvrirUnDocument(page) {
    await page.evaluate(() => {
        const blobs = {};
        window.travauxStockage.stockerBlob = async (id, blob) => { blobs[id] = blob; };
        window.travauxStockage.recupererBlob = async (id) => blobs[id];
    });
    const png = Buffer.from((await page.evaluate(() => {
        const c = document.createElement('canvas');
        c.width = 600; c.height = 800;
        const x = c.getContext('2d');
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, 600, 800);
        return c.toDataURL('image/png');
    })).split(',')[1], 'base64');
    const [choix] = await Promise.all([
        page.waitForEvent('filechooser'),
        page.locator('#model-toolbar [data-action="modelisation.ouvrirFichierLocal"]').click()
    ]);
    await choix.setFiles({ name: 'banc-onglet-animation.png', mimeType: 'image/png', buffer: png });
    await page.waitForFunction(() => window.travauxAnnotation.estActif()
        && document.getElementById('model-canvas-annotation').width > 100);
}

test('1 · un toucher sur « Animation » montre le tableau blanc ; quatre sous-onglets ; rien n\'est écrit sans document', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await ouvrir(page, 1180, 820);

    // Par l'identifiant : le mot « Accueil » porte parfois la pastille des nouveautés.
    expect(await barre(page).locator('button').evaluateAll((l) => l.map((b) => b.dataset.onglet)))
        .toEqual(['accueil', 'calendrier', 'conception', 'animation', 'evaluations', 'suivi', 'labo']);
    await expect(ongletAnimation(page)).toHaveText('Animation');

    // Ce qui est rangé avant le toucher, clé par clé (localStorage) et en base (memoryCache).
    const photo = () => page.evaluate(() => {
        const local = {};
        for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); local[k] = localStorage.getItem(k); }
        const base = {};
        if (window.db && db.memoryCache) for (const [k, v] of db.memoryCache.entries()) base[k] = JSON.stringify(v);
        return { local, base };
    });
    const avant = await photo();

    await ongletAnimation(page).click();
    await expect(page.locator('#section-animation')).toBeVisible();
    await expect(page.locator('#animation-tableau-blanc')).toBeVisible();
    await expect(page.locator('#model-conteneur-principal #model-toolbar')).toBeVisible();
    await expect(page.locator('#sous-navigation button')).toHaveText(['Tableau blanc', 'Questions flash', 'Tirage au sort', 'Équipes']);
    await expect(sousOnglet(page, 'tableau-blanc')).toHaveClass(/actif/);
    // Une écriture différée aurait le temps d'arriver : on attend que deux lectures de suite soient les mêmes.
    let apres = await photo();
    await expect.poll(async () => { const p = await photo(); const pose = JSON.stringify(p) === JSON.stringify(apres); apres = p; return pose; },
        { message: 'le rangement ne bouge plus', intervals: [400] }).toBe(true);
    // `laboCodex.outilsRecents` : la page visitée, c'est l'accueil qui la note (voulu) ; `mesure*` : le compteur de pages.
    const voulues = (k) => /outilsRecents|^mesure|mesureUsage|derniere(Section|SousSection)|sectionActive|sousSectionActive/i.test(k);
    const ecarts = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k] && !voulues(k));
    expect(ecarts(avant.local, apres.local), 'clés de localStorage touchées par l\'ouverture').toEqual([]);
    expect(ecarts(avant.base, apres.base), 'clés de la base touchées par l\'ouverture').toEqual([]);

    // Chaque sous-onglet montre son outil, seul.
    for (const [nom, cible] of [['questions', '#questions-container'], ['tirage', '#tirage-container'], ['equipes', '#equipes-container'], ['tableau-blanc', '#model-conteneur-principal']]) {
        await sousOnglet(page, nom).click();
        await expect(page.locator(`#animation-${nom}`)).toBeVisible();
        await expect(page.locator(cible)).toBeVisible();
        expect(await page.locator('#section-animation > .sous-section').evaluateAll((l) => l.filter((e) => e.offsetParent !== null).length)).toBe(1);
    }
    expect(erreurs).toEqual([]);
});

for (const [largeur, hauteur] of [[1180, 820], [820, 1180]]) {
    test(`2 · ${largeur} px · document ouvert, aller à Équipes puis revenir : annotation éteinte, puis document retrouvé`, async ({ page }) => {
        test.setTimeout(120000);
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(String(e)));
        await ouvrir(page, largeur, hauteur);
        await ongletAnimation(page).click();
        await ouvrirUnDocument(page);

        // Le document ouvert : la zone finit au bas de la fenêtre (les 88 px de l'ancienne rangée sont rendus), sans déborder.
        const zone = await page.locator('.model-zone-document').boundingBox();
        expect(zone.height, 'la zone du document a une vraie hauteur').toBeGreaterThan(hauteur * 0.5);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 'aucun défilement de côté').toBeLessThanOrEqual(0);

        await sousOnglet(page, 'equipes').click();
        await expect(page.locator('#animation-equipes')).toBeVisible();
        expect(await page.evaluate(() => window.travauxAnnotation.estActif()), 'annotation éteinte hors du tableau blanc').toBe(false);

        await sousOnglet(page, 'tableau-blanc').click();
        await page.waitForFunction(() => window.travauxAnnotation.estActif()
            && document.getElementById('model-canvas-annotation').width > 100);
        await expect(page.locator('#model-canvas-document')).toBeVisible();

        // Quitter l'onglet par la barre (vers l'accueil, qui n'a pas de sous-onglets) éteint aussi l'annotation.
        await barre(page).locator('button[data-onglet="accueil"]').click();
        expect(await page.evaluate(() => window.travauxAnnotation.estActif()), 'annotation éteinte à l\'accueil').toBe(false);
        expect(erreurs).toEqual([]);
    });
}

for (const largeur of [820, 1024, 1180]) {
    test(`3 · ${largeur} px · la barre ne chevauche ni le logo ni le Codex, et tient sur une ligne`, async ({ page }) => {
        await ouvrir(page, largeur, 900);
        const m = await page.evaluate(() => {
            const r = (s) => document.querySelector(s).getBoundingClientRect();
            const boutons = [...document.querySelectorAll('.entete .navigation-principale:not(.navigation-vue-ortho) button')]
                .filter((b) => b.offsetParent !== null).map((b) => b.getBoundingClientRect());
            return {
                gauche: Math.min(...boutons.map((b) => b.left)), droite: Math.max(...boutons.map((b) => b.right)),
                hauts: [...new Set(boutons.map((b) => Math.round(b.top)))], nombre: boutons.length,
                logo: r('.entete .entete-logo').right,
                actions: r('.entete-actions').left,
                debord: document.documentElement.scrollWidth - window.innerWidth
            };
        });
        expect(m.nombre).toBe(7);
        expect(m.hauts.length, 'une seule ligne').toBe(1);
        expect(m.gauche, 'à droite du logo').toBeGreaterThanOrEqual(m.logo);
        expect(m.droite, 'à gauche du Codex').toBeLessThanOrEqual(m.actions);
        expect(m.debord).toBeLessThanOrEqual(0);
    });
}

test('4 · le thème : un bouton à gauche du groupe actif sur l\'accueil, une ligne du menu dans la vue des services', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await ouvrir(page, 1180, 820, { demo: false });

    // ↻ 1er janv. 2027 (Grégoire) : en enseignement, le thème a son bouton à gauche du groupe actif et n'est plus dans le menu.
    // Un espace de services d'aide n'a pas la bande du groupe : la ligne du menu y reste.
    /** Ouvre le menu, lit le mot, touche la ligne ; le menu se referme et le thème a changé ; puis revient au clair. */
    const allerEtRetour = async (vue) => {
        await expect(page.locator('body'), vue).toHaveClass(/mode-clair/);
        await ouvrirMenu(page);
        const ligne = page.locator('#entete-menu-panneau > #menu-theme-services');
        await expect(ligne, vue + ' : la ligne du thème se voit').toBeVisible();
        await expect(ligne).toHaveText('Mode sombre');
        await ligne.click();
        await expect(page.locator('body'), vue + ' : sombre').not.toHaveClass(/mode-clair/);
        await expect(page.locator('#entete-menu-panneau')).toBeHidden();
        await ouvrirMenu(page);
        await expect(ligne).toHaveText('Mode clair');
        await ligne.click();
        await expect(page.locator('body'), vue + ' : de retour au clair').toHaveClass(/mode-clair/);
    };

    await expect(page.locator('#aud')).toBeVisible();   // ↻ 30 déc. 2026 (accueil unique) : un espace vide s'ouvre sur l'accueil et sa démarche
    await expect(page.locator('.entete-actions > #btn-toggle-theme-nav'), 'pas de bouton dans la barre du haut').toHaveCount(0);
    const bouton = page.locator('.bande-groupe-centre > #btn-toggle-theme-nav');
    await expect(bouton).toBeVisible();
    await expect(bouton).toHaveAccessibleName('Passer au mode sombre');
    const [b, g, a] = await Promise.all(['#btn-toggle-theme-nav', '.groupe-selecteur', '#btn-toggle-anonymisation-nav'].map((sel) => page.locator(sel).boundingBox()));
    expect(b.x + b.width, 'à gauche du groupe actif').toBeLessThanOrEqual(g.x);
    expect(a.x, 'l\'anonymisation à droite').toBeGreaterThanOrEqual(g.x + g.width);
    await bouton.click();
    await expect(page.locator('body')).not.toHaveClass(/mode-clair/);
    await expect(bouton).toHaveAccessibleName('Passer au mode clair');
    await bouton.click();
    await expect(page.locator('body')).toHaveClass(/mode-clair/);
    await ouvrirMenu(page);
    await expect(page.locator('#entete-menu-panneau > #menu-theme-services'), 'en enseignement, plus de ligne du thème dans le menu').toBeHidden();
    await page.keyboard.press('Escape');

    // La vue des services : l'accueil crée un service (noms fictifs).
    await page.locator('.accueil-premiers-liens').getByRole('button', { name: 'Tu offres un service d’aide ?' }).click();
    await page.locator('#rencontres-dateDebut').fill('2026-08-24');
    await page.locator('#rencontres-dateFin').fill('2026-12-18');
    await page.locator('#rencontres-nomService').fill('Service du banc (fictif)');
    await page.locator('#rencontres-eleves').fill('Zoé Tremblay-Fictif');
    await page.locator('[data-action="creerMonService"]').click();
    await expect(page.locator('body')).toHaveClass(/vue-ortho/);
    await allerEtRetour('vue des services');
    expect(erreurs).toEqual([]);
});

test('5 · une carte rangée sous l\'ancien nom « labo-animation » devient « Tableau blanc », sans réécriture à l\'ouverture', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrir(page, 1180, 900);
    // L'état d'une personne qui avait choisi « Animation » dans la 1.307 : la carte rangée, et la page dans les récentes.
    const RANGE = { version: 1, cartes: ['labo-animation', 'evaluations-liste-evaluations'] };
    const range = await page.evaluate(async (r) => {
        db.setSync('outilsAccueil', r);
        localStorage.setItem('laboCodex.outilsRecents', JSON.stringify(['labo-animation']));
        afficherSection('accueil');
        window.afficherAccueil();
        await new Promise((res) => setTimeout(res, 600));
        return db.getSync('outilsAccueil', null);
    }, RANGE);
    expect(range, 'ouvrir l\'accueil ne réécrit pas ce qui est rangé').toEqual(RANGE);

    // La carte CHOISIE est traduite (clé « c: »), et la page récente, traduite elle aussi, ne la double pas (aucune clé « r: »).
    const cles = () => page.locator('#auj-to .auj-to-grille .auj-to-case').evaluateAll((l) => l.map((e) => e.dataset.cle));
    expect((await cles()).filter((c) => /tableau-blanc|labo-animation/.test(c))).toEqual(['c:animation-tableau-blanc']);
    await expect(page.locator('#auj-to .auj-to-case[data-id="animation-tableau-blanc"] .auj-to-nom')).toHaveText('Tableau blanc');

    // Seule dans les récentes, l'ancienne page devient la carte récente « Tableau blanc ».
    await page.evaluate(() => {
        db.setSync('outilsAccueil', { version: 1, cartes: ['evaluations-liste-evaluations'] });
        localStorage.setItem('laboCodex.outilsRecents', JSON.stringify(['labo-animation']));
        window.afficherAccueil();
    });
    await expect.poll(async () => (await cles()).filter((c) => /tableau-blanc|labo-animation/.test(c))).toEqual(['r:animation-tableau-blanc']);
    expect(await page.evaluate(() => localStorage.getItem('laboCodex.outilsRecents')), 'les récentes ne sont pas réécrites à l\'ouverture').toBe(JSON.stringify(['labo-animation']));

    // La carte mène au tableau blanc.
    await page.locator('#auj-to .auj-to-case[data-id="animation-tableau-blanc"] .auj-to-carte').click();
    await expect(page.locator('#animation-tableau-blanc')).toBeVisible();
    await expect(sousOnglet(page, 'tableau-blanc')).toHaveClass(/actif/);
});

test('6 · sous 780 px, « Animation » est dans la liste des sections et y mène', async ({ page }) => {
    await ouvrir(page, 390, 844);
    await expect(barre(page)).toBeHidden();
    await page.locator('#entete-section-bouton').click();
    const liste = page.locator('#entete-sections-liste button');
    expect(await liste.evaluateAll((l) => l.map((b) => b.dataset.param))).toEqual(['accueil', 'calendrier', 'conception', 'animation', 'evaluations', 'suivi', 'labo']);
    await liste.filter({ hasText: 'Animation' }).click();
    await expect(page.locator('#animation-tableau-blanc')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('7 · « Cheminement » : dernier sous-onglet de Suivi (↻ 1er janv. 2027), même page qu\'avant', async ({ page }) => {
    await ouvrir(page, 1180, 820);
    await barre(page).locator('button[data-onglet="suivi"]').click();
    const boutons = page.locator('#sous-navigation button');
    await expect(boutons.last()).toHaveText('Cheminement');
    await expect(boutons.last()).toHaveAttribute('data-sous-onglet', 'suivi-longitudinal');
    expect(await boutons.allTextContents()).not.toContain('Animation');
    await boutons.last().click();
    await expect(page.locator('#suivi-longitudinal')).toBeVisible();
});

test('captures', async ({ page }) => {
    test.skip(!CAPTURES, 'CAPTURES_ANIMATION=<dossier> pour écrire les captures');
    test.setTimeout(240000);
    for (const [largeur, hauteur] of [[1180, 820], [820, 1180]]) {
        await ouvrir(page, largeur, hauteur);
        for (const theme of ['clair', 'sombre']) {
            if (theme === 'sombre') { await page.locator('#btn-toggle-theme-nav').click(); }
            const nom = (quoi) => path.join(CAPTURES, `animation-${quoi}-${largeur}-${theme}.png`);
            await ongletAnimation(page).click();
            await expect(page.locator('#model-conteneur-principal #model-toolbar')).toBeVisible();
            await page.screenshot({ path: nom('tableau-blanc') });
            for (const s of ['questions', 'tirage', 'equipes']) {
                await sousOnglet(page, s).click();
                await expect(page.locator(`#animation-${s}`)).toBeVisible();
                await page.screenshot({ path: nom(s) });
            }
            await ouvrirMenu(page);
            await page.screenshot({ path: nom('menu-ouvert') });
            await page.keyboard.press('Escape');
            await barre(page).locator('button[data-onglet="labo"]').click();
            await expect(page.locator('#sous-navigation button').last()).toHaveText('Cheminement');
            await page.screenshot({ path: nom('labo-cheminement') });
        }
        await page.locator('#btn-toggle-theme-nav').click();
    }
});
