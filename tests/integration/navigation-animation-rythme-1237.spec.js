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
// ↻ 27 déc. 2026 (onglet Animation, décision de Grégoire) : « Animation » a quitté Labo pour devenir un onglet principal. La rangée
// de quatre boutons est devenue la rangée des sous-onglets (Tableau blanc, Questions flash, Tirage au sort, Équipes) : ce banc
// garde ses cinq mesures, jouées sur les sous-onglets. Le banc `onglet-animation-2026-12-27.spec.js` porte ce qui est neuf.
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
const rangee = (page) => page.locator('#sous-navigation button[data-sous-onglet^="animation-"]');
const outil = (page, nom) => page.locator(`#sous-navigation button[data-sous-onglet="animation-${nom}"]`);

test('#1237 · la navigation : Animation hors de Suivi et de Labo, Rythme après Exporter', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    const consoleErreurs = [];
    page.on('console', (m) => { if (m.type() === 'error' && /ID inconnu|introuvable/.test(m.text())) consoleErreurs.push(m.text()); });
    await ouvrir(page, 1180, 900);

    await page.locator('[data-onglet="labo"]').first().click();
    // ↻ 1.288, lot D (23 déc. 2026) : « Observation » a quitté Labo pour Suivi, sous le nom « Dépistage ».
    // ↻ 27 déc. 2026 : « Animation » est un onglet principal ; « Suivi longitudinal » s'appelle « Cheminement ».
    expect(await sousOnglets(page)).toEqual(['Comparaison', 'Études', 'Bilan']);   // ↻ 1er janv. 2027 : « Cheminement » est passé dans Suivi
    await page.locator('[data-onglet="animation"]').first().click();
    expect(await sousOnglets(page)).toEqual(['Tableau blanc', 'Questions flash', 'Tirage au sort', 'Équipes']);
    await page.locator('[data-onglet="evaluations"]').first().click();
    expect(await sousOnglets(page)).toEqual(['Préparer', 'Liste', 'Tableau de notation', 'Annoter', 'Exporter', 'Rythme']);
    await page.locator('[data-onglet="suivi"]').first().click();
    expect(await sousOnglets(page)).not.toContain('Animation');

    // Les anciens identifiants sont partis avec les pages (aucun alias).
    expect(await page.evaluate(() => ['suivi-animation', 'labo-modelisation', 'labo-rythme', 'labo-animation'].map((id) => !!document.getElementById(id)))).toEqual([false, false, false, false]);
    expect(await page.evaluate(() => ['animation-tableau-blanc', 'animation-questions', 'animation-tirage', 'animation-equipes', 'evaluations-rythme'].map((id) => document.getElementById(id)?.parentElement?.id)))
        .toEqual(['section-animation', 'section-animation', 'section-animation', 'section-animation', 'section-evaluations']);

    // Les bulles des deux onglets déplacés suivent.
    await expect(page.locator('.navigation-boutons [data-onglet="animation"]')).toHaveAttribute('data-tooltip', 'nav-animation');
    await page.locator('[data-onglet="animation"]').first().click();
    await expect(outil(page, 'tableau-blanc')).toHaveAttribute('data-tooltip', 'outil-modelisation');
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

test('#1237 · l’Animation : une rangée de quatre sous-onglets, un outil à la fois, sur toute la largeur', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await ouvrir(page, 1180, 900);
    await page.locator('.navigation-boutons [data-onglet="animation"]').click();
    await expect(page.locator('#section-animation')).toBeVisible();

    expect(await rangee(page).allTextContents()).toEqual(['Tableau blanc', 'Questions flash', 'Tirage au sort', 'Équipes']);   // ↻ 27 déc. 2026 : les sous-onglets, le tableau blanc en tête
    // La rangée de boutons dans la page est partie, comme la barre latérale avant elle.
    expect(await page.locator('#section-animation .rangee-selection, #section-animation .sidebar-navigation, #section-animation .sidebar-item, #section-animation .layout-sidebar-2col, [data-outil-animation]').count()).toBe(0);
    // Le sous-onglet ouvert à l'arrivée : le tableau blanc.
    await expect(page.locator('#sous-navigation button.actif')).toHaveText('Tableau blanc');
    await expect(page.locator('#model-conteneur-principal')).toBeVisible();

    const panneaux = { 'tableau-blanc': '#model-conteneur-principal', questions: '#questions-container', tirage: '#tirage-container', equipes: '#equipes-container' };
    for (const [nom, sel] of Object.entries(panneaux)) {
        await outil(page, nom).click();
        for (const [autre, selAutre] of Object.entries(panneaux)) {
            if (autre === nom) await expect(page.locator(selAutre), `${nom} affiché`).toBeVisible();
            else await expect(page.locator(selAutre), `${autre} caché quand ${nom} est choisi`).toBeHidden();
        }
        await expect(page.locator('#sous-navigation button.actif')).toHaveCount(1);
        await expect(outil(page, nom)).toHaveClass(/actif/);
        // L'outil prend toute la largeur de la page.
        const largeurPage = await page.locator('#animation-' + nom).evaluate((el) => el.getBoundingClientRect().width);
        const largeur = await page.locator(sel).evaluate((el) => el.getBoundingClientRect().width);
        expect(Math.abs(largeur - largeurPage), `${nom} : ${largeur} px sur ${largeurPage}`).toBeLessThanOrEqual(1);
    }
    // La rangée tient sur une ligne à 1180 px.
    const boites = await rangee(page).evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect()).map((r) => ({ h: r.height, y: r.top })));
    expect(new Set(boites.map((b) => Math.round(b.y))).size).toBe(1);
    expect(erreurs).toEqual([]);
});

test('#1237 · le tableau blanc : allumé à l’ouverture de son sous-onglet, nettoyé au changement d’outil et à la sortie de l’onglet', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await ouvrir(page, 1180, 900);
    // Tant que son sous-onglet n'est pas ouvert, le tableau blanc ne construit rien.
    await page.evaluate(() => { afficherSection('suivi'); });
    expect(await page.locator('#model-conteneur-document').count()).toBe(0);
    // ↻ 27 déc. 2026 : un toucher sur « Animation » l'ouvre, sans geste de plus.
    await page.locator('.navigation-boutons [data-onglet="animation"]').click();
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
    await outil(page, 'tirage').click();
    expect(await page.evaluate(() => window.__contextesRendus), 'changer d\'outil rend le contexte').toBe(1);
    await expect(page.locator('#model-conteneur-principal')).toBeHidden();
    await expect(page.locator('#tirage-container')).toBeVisible();
    expect(await page.evaluate(() => travauxAnnotation.estActif())).toBe(false);

    // Revenir à l'outil rouvre le document laissé ouvert (mémoire de la séance), comme le retour sur l'ancien onglet.
    await outil(page, 'tableau-blanc').click();
    await documentVisible();

    // Quitter l'onglet depuis le tableau blanc nettoie aussi (js/navigation.js).
    await page.evaluate(() => { afficherSection('evaluations'); afficherSousSection('evaluations-liste'); });
    await expect(page.locator('#evaluations-liste')).toBeVisible();
    expect(await page.evaluate(() => window.__contextesRendus), 'quitter la page rend le contexte').toBe(2);
    expect(await page.evaluate(() => travauxAnnotation.estActif())).toBe(false);
    // Au retour sur l'onglet, le tableau blanc s'ouvre (premier sous-onglet), et il se rallume.
    await page.evaluate(() => { afficherSection('animation'); });
    await expect(page.locator('#sous-navigation button.actif')).toHaveText('Tableau blanc');
    await expect(page.locator('#model-conteneur-document')).toBeVisible();
    await documentVisible();

    // Quitter l'onglet depuis un AUTRE outil ne touche pas à la visionneuse (le nettoyage ne fait rien).
    await outil(page, 'questions').click();
    expect(await page.evaluate(() => window.__contextesRendus), 'revenir à un autre outil rend le contexte').toBe(3);
    await page.evaluate(() => afficherSection('suivi'));
    expect(await page.evaluate(() => window.__contextesRendus), 'aucun nettoyage de la Modélisation hors de son outil').toBe(3);
    // ↻ 27 déc. 2026 : vers l'accueil, qui n'a pas de sous-onglet, le tableau s'éteint aussi (ce chemin ne nettoyait rien).
    await page.evaluate(() => afficherSection('animation'));
    await page.evaluate(() => afficherSection('accueil'));
    expect(await page.evaluate(() => window.__contextesRendus), 'quitter vers l\'accueil rend le contexte').toBe(4);
    expect(await page.evaluate(() => travauxAnnotation.estActif())).toBe(false);
    expect(erreurs).toEqual([]);
});

for (const largeur of [820, 1180]) {
    test(`#1237 · à ${largeur} px : les six sous-onglets d’Évaluation sur une ligne, aucune page ne défile de côté`, async ({ page }) => {
        test.setTimeout(180000);
        await ouvrir(page, largeur, largeur === 820 ? 1180 : 900);
        const mesures = {};
        for (const [section, ss] of [['evaluations', 'evaluations-rythme'], ['animation', 'animation-equipes']]) {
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
        for (const section of ['evaluations', 'animation']) {
            expect(mesures[section].lignes, `${section} : une seule ligne d'onglets`).toBe(1);
            expect(mesures[section].droite, `${section} : le dernier onglet reste dans la fenêtre`).toBeLessThanOrEqual(largeur);
            expect(mesures[section].barreDefile, `${section} : la barre ne défile pas`).toBe(false);
            expect(mesures[section].pageDefile, `${section} : la page ne défile pas de côté`).toBe(false);
        }
        // La rangée de l'Animation : à 820 px aussi, les quatre sous-onglets tiennent dans la page.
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
            await page.evaluate(() => { afficherSection('animation'); });
            for (const nom of ['tableau-blanc', 'questions', 'tirage', 'equipes']) {
                await outil(page, nom).click();
                await expect(page.locator('#animation-' + nom)).toBeVisible();
                await page.screenshot({ path: path.join(CAPTURES, `animation-${nom}-${suffixe}.png`) });
            }
            await page.evaluate(() => { afficherSection('evaluations'); });
            await page.locator('#sous-navigation button[data-sous-onglet="evaluations-rythme"]').click();
            await expect(page.locator('#rythme-tableau-activites')).not.toContainText('Chargement des données');
            await page.screenshot({ path: path.join(CAPTURES, `evaluation-rythme-${suffixe}.png`) });
        });
    }
}
