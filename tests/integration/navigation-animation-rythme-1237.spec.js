import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #1237 ET LE DÉPLACEMENT DE RYTHME (23 déc. 2026, décisions de Grégoire de 7 h 45 à 8 h 34) — DANS LA VRAIE PAGE, PAR LE GESTE.
//
//   1. la navigation : « Animation » est dans Labo, à la place de « Modélisation » ; « Rythme » est le dernier
//      sous-onglet d'Évaluation, après « Exporter » ; Suivi n'a plus « Animation » ; les anciens identifiants n'existent plus ;
//   2. la page Animation : une rangée de quatre boutons (le modèle de la rangée des sections du profil), plus de barre
//      latérale ; un outil à la fois, sur toute la largeur ;
//   3. Modélisation, quatrième outil : elle s'allume quand on la choisit, se nettoie quand on choisit un autre outil ou
//      qu'on quitte la page (l'annotation ne reste pas active, le contexte de la visionneuse est rendu) ;
//   4. Rythme : la page garde son contenu et se dessine à l'arrivée ;
//   5. à 820 px (iPad en portrait) : les six sous-onglets d'Évaluation tiennent sur une ligne, la page ne défile pas
//      de côté, et la rangée de l'Animation non plus.
//
// CAPTURES_1237=<dossier> écrit les captures pour Grégoire (1180 et 820 px, clair et sombre).
// ⚠ Stockage vidé UNE fois, avant le reload (pas en addInitScript : il se rejouerait au reload).

const CAPTURES = process.env.CAPTURES_1237;

async function ouvrir(page, largeur, hauteur) {
    page.on('dialog', (d) => d.dismiss());
    await page.setViewportSize({ width: largeur, height: hauteur });
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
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
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        await window.activerModeDemo();
        await new Promise((r) => setTimeout(r, 1500));
    });
}

const sousOnglets = (page) => page.locator('#sous-navigation button').allTextContents();
const rangee = (page) => page.locator('#labo-animation .rangee-selection-section');

test('#1237 · la navigation : Animation dans Labo à la place de Modélisation, Rythme après Exporter', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    const consoleErreurs = [];
    page.on('console', (m) => { if (m.type() === 'error' && /ID inconnu|introuvable/.test(m.text())) consoleErreurs.push(m.text()); });
    await ouvrir(page, 1180, 900);

    await page.locator('[data-onglet="labo"]').first().click();
    // ↻ 1.288, lot D (23 déc. 2026) : « Observation » a quitté Labo pour Suivi, sous le nom « Dépistage ».
    expect(await sousOnglets(page)).toEqual(['Animation', 'Exploration', 'Études', 'Bilan', 'Suivi longitudinal']);
    await page.locator('[data-onglet="evaluations"]').first().click();
    expect(await sousOnglets(page)).toEqual(['Préparer', 'Liste', 'Tableau de notation', 'Annoter', 'Exporter', 'Rythme']);
    await page.locator('[data-onglet="suivi"]').first().click();
    expect(await sousOnglets(page)).not.toContain('Animation');

    // Les anciens identifiants sont partis avec les pages (aucun alias).
    expect(await page.evaluate(() => ['suivi-animation', 'labo-modelisation', 'labo-rythme'].map((id) => !!document.getElementById(id)))).toEqual([false, false, false]);
    expect(await page.evaluate(() => ['labo-animation', 'evaluations-rythme'].map((id) => document.getElementById(id)?.parentElement?.id))).toEqual(['section-labo', 'section-evaluations']);

    // Les bulles des deux onglets déplacés suivent.
    await page.locator('[data-onglet="labo"]').first().click();
    await expect(page.locator('#sous-navigation button[data-sous-onglet="labo-animation"]')).toHaveAttribute('data-tooltip', 'nav-labo-animation');
    await page.locator('[data-onglet="evaluations"]').first().click();
    await expect(page.locator('#sous-navigation button[data-sous-onglet="evaluations-rythme"]')).toHaveAttribute('data-tooltip', 'nav-eval-rythme');

    // Rythme : la page garde son contenu, et se dessine à l'arrivée (le tableau quitte « Chargement des données… »).
    await page.locator('#sous-navigation button[data-sous-onglet="evaluations-rythme"]').click();
    await expect(page.locator('#evaluations-rythme')).toBeVisible();
    for (const id of ['rythme-tableau-activites', 'rythme-estimation', 'rythme-preferences', 'rythme-portrait', 'rythme-pref-date-objectif', 'rythme-pref-heures-jour']) {
        expect(await page.locator('#evaluations-rythme #' + id).count(), id).toBe(1);
    }
    await expect(page.locator('#rythme-tableau-activites')).not.toContainText('Chargement des données');

    expect(consoleErreurs).toEqual([]);
    expect(erreurs).toEqual([]);
});

test('#1237 · la page Animation : une rangée de quatre boutons, un outil à la fois, sur toute la largeur', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await ouvrir(page, 1180, 900);
    await page.evaluate(() => { afficherSection('labo'); afficherSousSection('labo-animation'); });
    await expect(page.locator('#labo-animation')).toBeVisible();

    expect(await rangee(page).allTextContents()).toEqual(['Questions flash', 'Tirage au sort', 'Équipes', 'Tableau blanc']);   // ↻ 27 déc. 2026 : l'outil renommé (tableau blanc, lot A)
    // La barre latérale est partie, ses classes avec elle.
    expect(await page.locator('#labo-animation .sidebar-navigation, #labo-animation .sidebar-item, #labo-animation .layout-sidebar-2col').count()).toBe(0);
    // Le bouton plein est celui de l'outil affiché : Questions flash à l'arrivée.
    await expect(page.locator('#labo-animation .rangee-selection-section[aria-current="true"]')).toHaveText('Questions flash');
    await expect(page.locator('#questions-container')).toBeVisible();

    const panneaux = { questions: '#questions-container', tirage: '#tirage-container', equipes: '#equipes-container', modelisation: '#model-conteneur-principal' };
    const largeurPage = await page.locator('#labo-animation').evaluate((el) => el.getBoundingClientRect().width);
    for (const [nom, sel] of Object.entries(panneaux)) {
        await page.locator(`#labo-animation .rangee-selection-section[data-param="${nom}"]`).click();
        for (const [autre, selAutre] of Object.entries(panneaux)) {
            if (autre === nom) await expect(page.locator(selAutre), `${nom} affiché`).toBeVisible();
            else await expect(page.locator(selAutre), `${autre} caché quand ${nom} est choisi`).toBeHidden();
        }
        await expect(page.locator('#labo-animation .rangee-selection-section[aria-current="true"]')).toHaveCount(1);
        await expect(page.locator(`#labo-animation .rangee-selection-section[data-param="${nom}"]`)).toHaveAttribute('aria-current', 'true');
        // L'outil prend toute la largeur de la page (plus de colonne de 280 px à sa gauche).
        const largeur = await page.locator(sel).evaluate((el) => el.getBoundingClientRect().width);
        expect(Math.abs(largeur - largeurPage), `${nom} : ${largeur} px sur ${largeurPage}`).toBeLessThanOrEqual(1);
    }
    // Les boutons sont des cibles tactiles (44 px), et la rangée tient sur une ligne à 1180 px.
    const boites = await rangee(page).evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect()).map((r) => ({ h: r.height, y: r.top })));
    for (const b of boites) expect(b.h).toBeGreaterThanOrEqual(44);
    expect(new Set(boites.map((b) => Math.round(b.y))).size).toBe(1);
    expect(erreurs).toEqual([]);
});

test('#1237 · Modélisation, quatrième outil : allumée au choix, nettoyée au changement d’outil et à la sortie de la page', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await ouvrir(page, 1180, 900);
    await page.evaluate(() => { afficherSection('labo'); afficherSousSection('labo-animation'); });
    await expect(page.locator('#labo-animation')).toBeVisible();

    // Tant qu'elle n'est pas choisie, Modélisation ne construit rien.
    expect(await page.locator('#model-conteneur-document').count()).toBe(0);
    await page.locator('#labo-animation .rangee-selection-section[data-param="modelisation"]').click();
    await expect(page.locator('#model-conteneur-document')).toBeVisible();
    await expect(page.locator('#model-toolbar [data-action="modelisation.ouvrirFichierLocal"]')).toBeVisible();
    await expect(page.locator('#model-placeholder-vide')).toContainText('+ Ouvrir');

    // WebKit sous Linux refuse de ranger un Blob dans IndexedDB depuis file:// (« Error preparing Blob/File data to be
    // stored in object store », mesuré le 23 déc. 2026) : « + Ouvrir » y échoue, sur main comme ici. Safari sur le Mac et
    // Chromium le font. Le banc sonde le navigateur : sans Blob en base, il juge le nettoyage sans document ouvert.
    const blobsEnBase = await page.evaluate(() => new Promise((res) => {
        const fin = (ok) => { try { indexedDB.deleteDatabase('banc-1237-sonde'); } catch (e) { /* rien */ } res(ok); };
        const req = indexedDB.open('banc-1237-sonde', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('s');
        req.onerror = () => fin(false);
        req.onsuccess = () => {
            try {
                const tx = req.result.transaction('s', 'readwrite');
                tx.objectStore('s').put(new Blob(['x']), 'k');
                tx.oncomplete = () => { req.result.close(); fin(true); };
                tx.onerror = tx.onabort = () => { req.result.close(); fin(false); };
            } catch (e) { fin(false); }
        };
    }));
    test.info().annotations.push({ type: 'document ouvert', description: blobsEnBase ? 'oui' : 'non (ce navigateur ne range pas de Blob en base depuis file://)' });
    const documentVisible = async () => { if (blobsEnBase) await expect(page.locator('#model-canvas-container')).toBeVisible(); };

    // Un document ouvert par le geste : « + Ouvrir », puis une image fabriquée par le banc.
    if (blobsEnBase) {
        const png = Buffer.from((await page.evaluate(() => {
            const canvas = document.createElement('canvas');
            canvas.width = 600; canvas.height = 800;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 600, 800);
            ctx.fillStyle = '#222222'; ctx.fillRect(60, 80, 480, 12);
            return canvas.toDataURL('image/png');
        })).split(',')[1], 'base64');
        const [choix] = await Promise.all([
            page.waitForEvent('filechooser'),
            page.locator('#model-toolbar [data-action="modelisation.ouvrirFichierLocal"]').click()
        ]);
        await choix.setFiles({ name: 'banc-1237.png', mimeType: 'image/png', buffer: png });
    }
    await documentVisible();

    // Changer d'outil nettoie : le document se ferme, le contexte de la visionneuse est rendu (`setContext(null)`).
    await page.evaluate(() => {
        window.__contextesRendus = 0;
        const vrai = travauxVisionneuse.setContext;
        travauxVisionneuse.setContext = function (ctx) { if (ctx === null) window.__contextesRendus++; return vrai.apply(this, arguments); };
    });
    await page.locator('#labo-animation .rangee-selection-section[data-param="tirage"]').click();
    expect(await page.evaluate(() => window.__contextesRendus), 'changer d\'outil rend le contexte').toBe(1);
    await expect(page.locator('#model-conteneur-principal')).toBeHidden();
    await expect(page.locator('#tirage-container')).toBeVisible();
    expect(await page.evaluate(() => travauxAnnotation.estActif())).toBe(false);

    // Revenir à l'outil rouvre le document laissé ouvert (mémoire de la séance), comme le retour sur l'ancien onglet.
    await page.locator('#labo-animation .rangee-selection-section[data-param="modelisation"]').click();
    await documentVisible();

    // Quitter la page depuis Modélisation nettoie aussi (js/navigation.js).
    await page.evaluate(() => { afficherSection('evaluations'); afficherSousSection('evaluations-liste'); });
    await expect(page.locator('#evaluations-liste')).toBeVisible();
    expect(await page.evaluate(() => window.__contextesRendus), 'quitter la page rend le contexte').toBe(2);
    expect(await page.evaluate(() => travauxAnnotation.estActif())).toBe(false);
    // Au retour sur la page, l'outil affiché est toujours Modélisation, et elle se rallume.
    await page.evaluate(() => { afficherSection('labo'); afficherSousSection('labo-animation'); });
    await expect(page.locator('#labo-animation .rangee-selection-section[aria-current="true"]')).toHaveText('Tableau blanc');
    await expect(page.locator('#model-conteneur-document')).toBeVisible();
    await documentVisible();

    // Quitter la page depuis un AUTRE outil ne touche pas à la visionneuse (le nettoyage ne fait rien).
    await page.locator('#labo-animation .rangee-selection-section[data-param="questions"]').click();
    expect(await page.evaluate(() => window.__contextesRendus), 'revenir à un autre outil rend le contexte').toBe(3);
    await page.evaluate(() => afficherSection('suivi'));
    expect(await page.evaluate(() => window.__contextesRendus), 'aucun nettoyage de la Modélisation hors de son outil').toBe(3);
    expect(erreurs).toEqual([]);
});

for (const largeur of [820, 1180]) {
    test(`#1237 · à ${largeur} px : les six sous-onglets d’Évaluation sur une ligne, aucune page ne défile de côté`, async ({ page }) => {
        test.setTimeout(180000);
        await ouvrir(page, largeur, largeur === 820 ? 1180 : 900);
        const mesures = {};
        for (const [section, ss] of [['evaluations', 'evaluations-rythme'], ['labo', 'labo-animation']]) {
            await page.evaluate(([s]) => afficherSection(s), [section]);
            await page.locator(`#sous-navigation button[data-sous-onglet="${ss}"]`).click();
            await expect(page.locator('#' + ss)).toBeVisible();
            mesures[section] = await page.evaluate(() => {
                const boutons = [...document.querySelectorAll('#sous-navigation button')].map((b) => b.getBoundingClientRect());
                const barre = document.getElementById('sous-navigation');
                return {
                    lignes: new Set(boutons.map((r) => Math.round(r.top))).size,
                    droite: Math.round(Math.max(...boutons.map((r) => r.right))),
                    largeurBoutons: Math.round(boutons.reduce((t, r) => t + r.width, 0)),
                    barreDefile: barre.scrollWidth > barre.clientWidth + 1,
                    pageDefile: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
                    fenetre: window.innerWidth
                };
            });
        }
        // eslint-disable-next-line no-console
        console.warn(`[#1237] ${largeur} px :`, JSON.stringify(mesures));
        for (const section of ['evaluations', 'labo']) {
            expect(mesures[section].lignes, `${section} : une seule ligne d'onglets`).toBe(1);
            expect(mesures[section].droite, `${section} : le dernier onglet reste dans la fenêtre`).toBeLessThanOrEqual(largeur);
            expect(mesures[section].barreDefile, `${section} : la barre ne défile pas`).toBe(false);
            expect(mesures[section].pageDefile, `${section} : la page ne défile pas de côté`).toBe(false);
        }
        // La rangée de l'Animation : à 820 px aussi, les quatre boutons tiennent dans la page.
        const rangeeDroite = await rangee(page).evaluateAll((bs) => Math.max(...bs.map((b) => b.getBoundingClientRect().right)));
        expect(rangeeDroite).toBeLessThanOrEqual(largeur);
    });
}

// ─── Captures pour Grégoire (CAPTURES_1237=<dossier>) ─────────────────────────────────────
for (const largeur of [1180, 820]) {
    for (const clair of [true, false]) {
        test(`captures · ${largeur} px, ${clair ? 'clair' : 'sombre'}`, async ({ page }) => {
            test.skip(!CAPTURES, 'CAPTURES_1237 non défini');
            test.setTimeout(180000);
            await ouvrir(page, largeur, largeur === 820 ? 1180 : 900);
            await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c); }, clair);
            const suffixe = `${largeur}-${clair ? 'clair' : 'sombre'}`;
            await page.evaluate(() => { afficherSection('labo'); });
            await page.locator('#sous-navigation button[data-sous-onglet="labo-animation"]').click();
            await expect(page.locator('#labo-animation')).toBeVisible();
            for (const outil of ['questions', 'tirage', 'equipes', 'modelisation']) {
                await page.locator(`#labo-animation .rangee-selection-section[data-param="${outil}"]`).click();
                await expect(page.locator(`#labo-animation [data-outil-animation="${outil}"]`)).toBeVisible();
                await page.screenshot({ path: path.join(CAPTURES, `animation-${outil}-${suffixe}.png`) });
            }
            await page.evaluate(() => { afficherSection('evaluations'); });
            await page.locator('#sous-navigation button[data-sous-onglet="evaluations-rythme"]').click();
            await expect(page.locator('#rythme-tableau-activites')).not.toContainText('Chargement des données');
            await page.screenshot({ path: path.join(CAPTURES, `evaluation-rythme-${suffixe}.png`) });
        });
    }
}
