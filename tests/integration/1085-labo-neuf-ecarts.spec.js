import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #1085 — NEUF ÉCARTS DE LA PARTIE 8 (LABO), lot C de la 1.301 (24 déc. 2026) — DANS LA VRAIE PAGE, PAR LE GESTE.
// La sentinelle Vitest (tests/unit/sentinelle-1085-labo-neuf-ecarts.test.js) tient les mots et la structure ; ici,
// ce que seul un navigateur montre :
//   1. Suivi › Dépistage : les champs chiffrés vont deux par rangée à 1180 px, chacun avec sa plage et ses étiquettes ;
//      à 820 px, un par rangée comme les options de la même carte, et rien ne déborde ;
//   2. le repère « note différée » de la liste des évaluations mène à sa case, dans Suivi › Dépistage ;
//   3. Évaluation › Rythme : une production dont l'activité n'a aucune durée mesurée paraît dans la charge, sans temps ;
//   4. le menu de pratique d'un groupe-cours n'offre pas une maquette ;
//   5. Labo › Suivi longitudinal dit d'où vient le R, en mode anonymisé seulement.
//
// CAPTURES_1085=<dossier> écrit les captures pour Grégoire. Démo seulement : aucune donnée réelle.
// ⚠ Stockage vidé UNE fois, avant le reload (pas en addInitScript : il se rejouerait au reload).

const CAPTURES = process.env.CAPTURES_1085;
const capture = async (cible, nom) => { if (CAPTURES) await cible.screenshot({ path: path.join(CAPTURES, nom) }); };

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

async function allerA(page, onglet, sousOnglet) {
    await page.locator(`[data-onglet="${onglet}"]`).first().click();
    await page.locator(`#sous-navigation button[data-sous-onglet="${sousOnglet}"]`).click();
    await expect(page.locator('#' + sousOnglet)).toBeVisible();
}

const CHAMPS = ['v2-pref-fenetre-patterns', 'v2-seuil-risque', 'v2-seuil-fragile', 'v2-seuil-acceptable', 'v2-seuil-bon'];
// Une seule lecture pour les cinq champs : lus un à un, la page pouvait finir de se poser entre deux (849 puis 841 px, 26 déc. 2026).
const boites = (page) => page.evaluate((ids) => Object.fromEntries(ids.map((i) => {
    const r = document.getElementById(i).closest('.groupe-form').getBoundingClientRect();
    return [i, { haut: Math.round(r.top + window.scrollY), gauche: Math.round(r.left), droite: Math.round(r.right), largeur: Math.round(r.width) }];
})), CHAMPS);

for (const [largeur, hauteur] of [[1180, 900], [820, 1180]]) {
    test(`#1085 · 8.2, 8.3, 8.8 — Suivi › Dépistage à ${largeur} px : les réglages en rangées, plage et étiquettes sous chacun`, async ({ page }) => {
        test.setTimeout(180000);
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(String(e)));
        await ouvrir(page, largeur, hauteur);
        await allerA(page, 'suivi', 'suivi-depistage');

        const b = await boites(page);
        if (largeur > 850) {
            // Deux par rangée : la fenêtre et la sensibilité côte à côte ; deux seuils côte à côte, le troisième dessous.
            expect(b['v2-seuil-risque'].haut).toBe(b['v2-pref-fenetre-patterns'].haut);
            expect(b['v2-seuil-risque'].gauche).toBeGreaterThan(b['v2-pref-fenetre-patterns'].droite - 1);
            expect(b['v2-seuil-acceptable'].haut).toBe(b['v2-seuil-fragile'].haut);
            expect(b['v2-seuil-acceptable'].gauche).toBeGreaterThan(b['v2-seuil-fragile'].droite - 1);
            expect(b['v2-seuil-bon'].haut).toBeGreaterThan(b['v2-seuil-fragile'].haut);
            expect(b['v2-seuil-bon'].gauche).toBe(b['v2-seuil-fragile'].gauche);
        } else {
            // iPad en portrait : `.grille-2col` passe à une colonne sous 850 px, comme les options de la même carte.
            const hauts = CHAMPS.map((id) => b[id].haut);
            expect(hauts).toEqual(hauts.slice().sort((x, y) => x - y));
            expect(new Set(hauts).size).toBe(CHAMPS.length);
            CHAMPS.forEach((id) => expect(b[id].gauche, id).toBe(b[CHAMPS[0]].gauche));
        }

        // Sous chaque champ : la plage en mots puis les étiquettes, visibles, et rien ne sort de la carte.
        for (const id of CHAMPS) {
            const bloc = page.locator('#' + id).locator('xpath=ancestor::div[contains(@class,"groupe-form")][1]');
            await expect(bloc.locator('small')).toContainText(/De \d+ \(.+\) à \d+ \(.+\)\./);
            expect(await bloc.locator('.etiquette-effet').count(), id).toBeGreaterThan(0);
            const deborde = await bloc.evaluate((el) => {
                const carte = el.closest('.carte').getBoundingClientRect();
                return Array.from(el.querySelectorAll('.etiquette-effet, small')).some((e) => e.getBoundingClientRect().right > carte.right + 1);
            });
            expect(deborde, id + ' déborde de sa carte').toBe(false);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

        // Les réglages s'enregistrent toujours : un seuil changé tient après un rechargement.
        await page.locator('#v2-pref-fenetre-patterns').fill('5');
        await page.locator('#v2-pref-fenetre-patterns').dispatchEvent('change');
        await expect.poll(() => page.evaluate(() => window.obtenirNombreProductionsPourPatterns())).toBe(5);

        await page.locator('#accordeon-acc-solo .sous-titre-bloc').scrollIntoViewIfNeeded();
        await capture(page.locator('#accordeon-acc-solo'), `depistage-solo-${largeur}.png`);
        await capture(page.locator('#accordeon-acc-acp'), `depistage-acp-${largeur}.png`);
        expect(erreurs).toEqual([]);
    });
}

test('#1085 · 8.30 — le repère « note différée » mène à sa case, dans Suivi › Dépistage', async ({ page }) => {
    test.setTimeout(180000);
    await ouvrir(page, 1180, 900);
    await allerA(page, 'suivi', 'suivi-depistage');
    await page.locator('#v2-pref-note-differee').check();
    await expect.poll(() => page.evaluate(() => window.noteDiffereeActive())).toBe(true);

    await allerA(page, 'evaluations', 'evaluations-liste');
    const repere = page.locator('#evaluations-liste button.badge-note-differee').first();
    await expect(repere).toBeVisible();
    await expect(repere).toHaveText('note différée');
    await capture(page, 'note-differee-repere-1180.png');
    await repere.click();

    await expect(page.locator('#suivi-depistage')).toBeVisible();
    await expect(page.locator('#v2-pref-note-differee')).toBeInViewport();
    await expect(page.locator('#evaluations-liste')).toBeHidden();
});

test('#1085 · 8.65 — Évaluation › Rythme : une production sans durée mesurée paraît dans la charge, sans temps', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await ouvrir(page, 1180, 900);

    // Une production fictive de plus, d'une activité jamais chronométrée, et cinq copies importées pour elle.
    await page.evaluate(() => {
        const productions = db.getSync(cle('productions'), []);
        productions.push({ id: 'PROD_1085_FICTIVE', titre: 'Artefact fictif', activiteApprentissage: 'Schéma de concepts (fictif)', isDemo: true });
        db.setSync(cle('productions'), productions);
        const fichiers = db.getSync(cle('fichiersTravaux'), []);
        ['DEMO001', 'DEMO002', 'DEMO003', 'DEMO004', 'DEMO005'].forEach((da, i) => {
            fichiers.push({ id: 'FT_1085_' + i, etudiantDA: da, productionId: 'PROD_1085_FICTIVE', nomFichier: 'copie-fictive-' + i + '.pdf', isDemo: true });
        });
        db.setSync(cle('fichiersTravaux'), fichiers);
    });

    await allerA(page, 'evaluations', 'evaluations-rythme');
    const tableau = page.locator('#rythme-table-charge');
    await expect(tableau).toBeVisible();
    const ligne = tableau.locator('tbody tr', { hasText: 'Artefact fictif' });
    await expect(ligne).toHaveCount(1);
    const cellules = await ligne.locator('td').allTextContents();
    // Production · Remise · Évaluées · Restantes · Moy. · Temps estimé
    expect(cellules.slice(2)).toEqual(['0', '5', '—', '—']);
    await expect(page.locator('#rythme-note-sans-mesure')).toBeVisible();
    await expect(tableau).not.toContainText('NaN');

    // Elle seule : les productions terminées de la démo, jamais chronométrées, restent absentes comme avant.
    await expect(tableau.locator('tbody tr')).toHaveCount(1);
    // Le planning ne place aucune heure pour elle.
    await expect(page.locator('#rythme-planning-contenu')).not.toContainText('Artefact fictif');

    await page.locator('#rythme-estimation').scrollIntoViewIfNeeded();
    await capture(page.locator('#rythme-estimation'), 'rythme-charge-apres-1180.png');
    expect(erreurs).toEqual([]);
});

test('#1085 · 8.53 — le menu de pratique d’un groupe-cours n’offre pas une maquette', async ({ page }) => {
    test.setTimeout(180000);
    await ouvrir(page, 1180, 900);
    const options = await page.evaluate(() => {
        const pratiques = db.getSync(cle('pratiquesConfigurables'), []);
        const source = pratiques[0];
        pratiques.push(Object.assign(JSON.parse(JSON.stringify(source)), {
            id: 'maquette-1085-fictive', nom: 'Maquette fictive', estMaquette: true, dansBibliotheque: true, inspireDe: { sourceId: source.id }
        }));
        db.setSync(cle('pratiquesConfigurables'), pratiques);
        window.populerDropdownsAssemblageV2();
        return {
            menu: Array.from(document.querySelectorAll('#v2-gc-pratique option')).map((o) => o.textContent),
            enBase: db.getSync(cle('pratiquesConfigurables'), []).map((p) => p.nom)
        };
    });
    expect(options.enBase).toContain('Maquette fictive');
    expect(options.menu.length).toBeGreaterThan(1);
    expect(options.menu).not.toContain('Maquette fictive');
});

test('#1085 · 8.36 — Labo › Suivi longitudinal dit d’où vient le R, en mode anonymisé seulement', async ({ page }) => {
    test.setTimeout(180000);
    await ouvrir(page, 1180, 900);
    await allerA(page, 'labo', 'labo-longitudinal');
    await expect(page.locator('#registre-longitudinal-conteneur > p').first()).toBeVisible();
    await expect(page.locator('#rl-aide-pseudonyme')).toHaveCount(0);

    await page.evaluate(async () => {
        await window.changerMode(window.MODES.ANONYMISATION);
        await new Promise((r) => setTimeout(r, 800));
    });
    await allerA(page, 'labo', 'labo-longitudinal');
    await expect(page.locator('#rl-aide-pseudonyme')).toBeVisible();
    await expect(page.locator('#rl-aide-pseudonyme')).toContainText('le R vient de « registre »');
    await capture(page, 'registre-anonymise-1180.png');
});
