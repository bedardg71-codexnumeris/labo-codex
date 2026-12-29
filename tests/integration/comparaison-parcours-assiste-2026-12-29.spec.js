import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { explorerSeul } from './harness/entree-demo-de-banc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// LABO › COMPARAISON, « DES TRIMESTRES » : LE PARCOURS ASSISTÉ (29 déc. 2026).
// Consigne : plans de travail/CONSIGNE-2026-12-29-comparaison-parcours-assiste.md (§ 4, critères 1 à 7).
// Tout se joue dans la démo (données fictives) ; ses évaluations sont réglées sur des échelles fictives au départ.

const CLE = 'comparaisonTrimestresAjouts';
const HYBRIDE = 'trimestre:demo#GC_DEMO';
const STANDARDS = 'trimestre:demo#GC_DEMO_STD';

async function entrerDansLaDemo(page, largeur) {
    await page.setViewportSize({ width: largeur || 1180, height: 820 });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.click('#entete-menu-bouton');
    await page.click('#menu-demo-explorer');
    await expect(page.locator('body')).toHaveClass(/mode-demo/, { timeout: 30000 });
    await explorerSeul(page);
}

/**
 * Deux échelles fictives sans seuils, copiées de celle que les évaluations de la démo emploient, citées à tour de rôle ;
 * une troisième, sans seuils, que rien n'emploie. `plage` : la deuxième a d'autres plages. `absente` : une évaluation sur
 * deux cite une échelle qui n'existe pas.
 */
async function preparerLesEchelles(page, o) {
    return page.evaluate((o) => {
        const echelles = db.getSync('demo_echellesTemplates', []);
        const evaluations = db.getSync('demo_evaluationsSauvegardees', []);
        const citee = evaluations.map((e) => e.echelleId).filter(Boolean)[0];
        const modele = echelles.find((e) => e.id === citee || e.idOriginal === citee);
        const copie = (id, nom) => {
            const c = JSON.parse(JSON.stringify(modele));
            delete c.idOriginal; delete c.seuilSuffisance; delete c.seuilMaitrise;
            return Object.assign(c, { id, nom });
        };
        const un = copie('FICTIVE_1', 'Fictive un');
        const deux = copie('FICTIVE_2', 'Fictive deux');
        if (o.plage) { const n = deux.niveaux.slice().sort((a, b) => Number(b.min) - Number(a.min)); n[0].min = Number(n[0].min) + 1; n[1].max = Number(n[1].max) + 1; }
        db.setSync('demo_echellesTemplates', echelles.concat([un, deux, copie('FICTIVE_3', 'Fictive trois')]));
        db.setSync('demo_evaluationsSauvegardees', evaluations.map((e, i) => Object.assign({}, e, { echelleId: i % 2 ? (o.absente ? 'NULLE_PART' : 'FICTIVE_2') : 'FICTIVE_1' })));
        return un.niveaux.slice().sort((a, b) => Number(a.min) - Number(b.min)).map((n) => n.code);
    }, o || {});
}

async function ouvrir(page) {
    await page.evaluate(() => { window.afficherSection('labo'); window.afficherSousSection('labo-comparateur'); });
    await page.click('[data-comparaison-mode="trimestres"]');
    await page.waitForFunction(() => { const c = window.ComparateurTrimestres._etat().calculs[0]; return c && c.etat === 'pret'; }, null, { timeout: 30000 });
}

const etape = (page, id) => page.locator('#comptri-etapes [data-etape="' + id + '"]');
const aller = (page, id) => etape(page, id).click();
const etat = (page) => page.evaluate(() => window.ComparateurTrimestres._etat());
const continuer = (page) => page.click('[data-ct-action="etape-suivante"]');

async function photoDuStockage(page) {
    return page.evaluate(async () => {
        const photo = {};
        (await db.keys()).forEach((k) => { photo[k] = JSON.stringify(db.getSync(k, null)); });
        return photo;
    });
}
const clesChangees = (a, b) => Object.keys(Object.assign({}, a, b)).filter((k) => a[k] !== b[k]).sort();

async function parLesGroupes(page) {
    await page.check('[data-ct-facon][value="groupes"]');
    await expect(page.locator('[data-ct-groupe-en-colonne]:checked')).toHaveCount(2, { timeout: 30000 });
}

async function poser(page, lot, suffisance, maitrise) {
    await page.selectOption('[data-ct-seuil-commun="suffisance"][data-ct-lot="' + lot + '"]', suffisance);
    await page.selectOption('[data-ct-seuil-commun="maitrise"][data-ct-lot="' + lot + '"]', maitrise);
    await page.click('[data-ct-action="poser-seuils"][data-ct-lot="' + lot + '"]');
}

test.describe('Labo › Comparaison, « Des trimestres » : le parcours assisté', () => {
    test.describe.configure({ timeout: 120000 });

    test('critères 1 et 6 : deux échelles employées sans seuils, une seule réponse ; une troisième, non employée, n’est pas nommée ; seule la clé des ajouts change', async ({ page }) => {
        await entrerDansLaDemo(page);
        const codes = await preparerLesEchelles(page);
        await ouvrir(page);
        await page.locator('[data-ct-groupe="0"][value="' + HYBRIDE + '"]').check();
        await aller(page, 'resultat');
        // Le problème vécu : des critères « sans repère », et la raison dite sous l'objet.
        await expect(page.locator('[data-raison="echelle-sans-reperes"]').first()).toContainText('échelle sans seuils');
        const avant = await photoDuStockage(page);
        await page.locator('[data-ct-action="aller-aux-seuils"]').first().click();
        expect((await etat(page)).etape).toBe('seuils');
        await expect(etape(page, 'seuils')).not.toHaveClass(/bc-complet/);

        const lot = page.locator('[data-ct-lot-de-seuils]');
        await expect(lot).toHaveCount(1);
        await expect(lot).toContainText('Fictive un');
        await expect(lot).toContainText('Fictive deux');
        await expect(lot.locator('li').first()).toContainText(/\d+\sévaluations?/);
        await expect(page.locator('#comptri-corps')).not.toContainText('Fictive trois');

        // Un seul niveau choisi : rien n'est posé, et l'écran le dit.
        await page.selectOption('[data-ct-seuil-commun="suffisance"]', codes[1]);
        await page.click('[data-ct-action="poser-seuils"]');
        await expect(page.locator('.comptri-refus')).toHaveText('Choisis les deux niveaux avant de poser les seuils.');
        expect(clesChangees(avant, await photoDuStockage(page))).toEqual([]);

        await poser(page, 0, codes[1], codes[codes.length - 1]);
        await expect(lot).toHaveCount(0);
        await expect(etape(page, 'seuils')).toHaveClass(/bc-complet/);
        expect(Object.keys(await page.evaluate(() => window.ComparaisonAjouts.lire().seuils)).sort()).toEqual(['trimestre:demo|FICTIVE_1', 'trimestre:demo|FICTIVE_2']);
        expect(clesChangees(avant, await photoDuStockage(page))).toEqual([CLE]);

        const objets = (await etat(page)).calculs[0].resume.objets;
        expect(objets.length).toBeGreaterThan(0);
        objets.forEach((o) => expect(o.raisons['echelle-sans-reperes'], o.nom).toBeUndefined());
        expect(objets.some((o) => o.comptes.force + o.comptes.progression + o.comptes.defi > 0)).toBe(true);
        await aller(page, 'resultat');
        await expect(page.locator('[data-raison="echelle-sans-reperes"]')).toHaveCount(0);
    });

    test('critère 2 : deux échelles aux plages différentes demandent deux réponses, et la première n’est posée que sur la sienne', async ({ page }) => {
        await entrerDansLaDemo(page);
        const codes = await preparerLesEchelles(page, { plage: true });
        await ouvrir(page);
        await aller(page, 'seuils');
        await expect(page.locator('[data-ct-lot-de-seuils]')).toHaveCount(2);
        const premier = await page.locator('[data-ct-lot-de-seuils="0"]').innerText();
        await poser(page, 0, codes[1], codes[codes.length - 1]);
        await expect(page.locator('[data-ct-lot-de-seuils]')).toHaveCount(1);
        expect(Object.keys(await page.evaluate(() => window.ComparaisonAjouts.lire().seuils))).toEqual(['trimestre:demo|' + (premier.includes('Fictive un') ? 'FICTIVE_1' : 'FICTIVE_2')]);
        await expect(etape(page, 'seuils')).not.toHaveClass(/bc-complet/);
        await poser(page, 0, codes[1], codes[codes.length - 1]);
        await expect(page.locator('[data-ct-lot-de-seuils]')).toHaveCount(0);
        expect(Object.keys(await page.evaluate(() => window.ComparaisonAjouts.lire().seuils)).length).toBe(2);
    });

    test('critère 3 : une évaluation qui cite une échelle absente, la raison et le compte sont dits', async ({ page }) => {
        await entrerDansLaDemo(page);
        const codes = await preparerLesEchelles(page, { absente: true });
        // Toutes les évaluations citent l'échelle absente : chaque élève évalué y est.
        await page.evaluate(() => db.setSync('demo_evaluationsSauvegardees', db.getSync('demo_evaluationsSauvegardees', []).map((e) => Object.assign({}, e, { echelleId: 'NULLE_PART' }))));
        expect(codes.length).toBeGreaterThan(2);
        await ouvrir(page);
        await aller(page, 'resultat');
        const objets = (await etat(page)).calculs[0].resume.objets;
        const touche = objets.find((o) => o.raisons['echelle-introuvable'] > 0);
        expect(touche).toBeTruthy();
        const ligne = page.locator('.comptri-ligne-objet', { hasText: touche.nom }).first();
        const n = touche.raisons['echelle-introuvable'];
        await expect(ligne.locator('[data-raison="echelle-introuvable"]')).toHaveText(n + '\u00a0élève' + (n > 1 ? 's' : '') + '\u00a0: échelle introuvable dans ce trimestre');
        await aller(page, 'seuils');
        await expect(page.locator('#comptri-corps')).toContainText('une échelle introuvable dans ce trimestre');
    });

    test('critère 4 : deux groupes d’un même trimestre, une colonne chacun, puis leur ordre change', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrir(page);
        await expect(etape(page, 'comparer')).not.toHaveClass(/bc-complet/);
        await parLesGroupes(page);
        await expect(etape(page, 'comparer')).toHaveClass(/bc-complet/);
        const e = await etat(page);
        expect(e.colonnes.map((c) => c.groupes)).toEqual([[HYBRIDE], [STANDARDS]]);
        expect(e.calculs.every((c) => c.etat === 'pret')).toBe(true);
        await page.locator('.comptri-ordre li').first().getByRole('button', { name: /^Descendre/ }).click();
        expect((await etat(page)).colonnes.map((c) => c.groupes)).toEqual([[STANDARDS], [HYBRIDE]]);
        // Le focus suit la colonne déplacée.
        expect(await page.evaluate(() => document.activeElement.getAttribute('data-ct-action') + document.activeElement.getAttribute('data-ct-col'))).toBe('deplacer1');
        // Décocher puis recocher un groupe : une colonne de moins, puis de retour.
        await page.uncheck('[data-ct-groupe-en-colonne][value="' + HYBRIDE + '"]');
        expect((await etat(page)).colonnes.map((c) => c.groupes)).toEqual([[STANDARDS]]);
        await page.check('[data-ct-groupe-en-colonne][value="' + HYBRIDE + '"]');
        expect((await etat(page)).colonnes.length).toBe(2);
    });

    test('critère 5 : des ajouts gardés avant le lot, « Continuer » mène droit au résultat, sans rien redemander', async ({ page }) => {
        await entrerDansLaDemo(page);
        const codes = await preparerLesEchelles(page);
        await page.evaluate((codes) => {
            const s = { suffisance: codes[1], maitrise: codes[codes.length - 1] };
            ['FICTIVE_1', 'FICTIVE_2'].forEach((id) => window.ComparaisonAjouts.garder('seuils', 'trimestre:demo|' + id, s));
        }, codes);
        await ouvrir(page);
        await page.selectOption('[data-ct-source="1"]', 'trimestre:demo');
        await page.waitForFunction(() => { const c = window.ComparateurTrimestres._etat().calculs[1]; return c && c.etat === 'pret'; });
        const avant = await photoDuStockage(page);
        await expect(etape(page, 'resultat')).toHaveClass(/bc-complet/);
        await continuer(page);
        expect((await etat(page)).etape).toBe('resultat');
        await expect(page.locator('.comptri-table')).toBeVisible();
        await expect(page.locator('.comptri-etape-titre')).toBeFocused();
        // Le titre n'est pas sous l'en-tête fixe : ce qu'on touche à son endroit, c'est lui.
        expect(await page.evaluate(() => { const t = document.querySelector('.comptri-etape-titre'); const r = t.getBoundingClientRect(); return t.contains(document.elementFromPoint(r.left + 10, r.top + r.height / 2)); })).toBe(true);
        // En revenant dans le mode pendant la visite, le résultat est encore ouvert.
        await page.click('[data-comparaison-mode="pratiques"]');
        await page.click('[data-comparaison-mode="trimestres"]');
        await expect(page.locator('.comptri-table')).toBeVisible();
        expect(clesChangees(avant, await photoDuStockage(page))).toEqual([]);
    });

    test('étape 3 : les paires de même nom sont confirmées d’un geste, sauf celle qu’on décoche ; les colonnes se rangent par trimestre', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrir(page);
        await page.evaluate(async () => {
            const lue = await window.Reserve.lireGroupeCoursEnBase('demo', 'GC_DEMO', { avecLaDemo: true });
            const session = window.CodexDataAnonyme.construire([{ meta: lue.meta, donnees: lue.donnees, dossier: lue.dossier }], { pseudonyme: '[enseignant·e]' });
            let texte = JSON.stringify(session.document);
            const ids = [];
            (session.document.bibliotheques.grilles || []).forEach((g) => (g.criteres || []).forEach((c) => { if (c && c.id) ids.push(String(c.id)); }));
            ids.sort((a, b) => b.length - a.length).forEach((id) => { texte = texte.split('"' + id + '"').join('"' + id + '_bis"'); });
            // Le fichier fictif devient celui de l'hiver 2024 : son trimestre et ses clés.
            const doc = JSON.parse(texte);
            Object.values(doc.groupes).forEach((g) => {
                const avant = g.trimestre + '_';
                Object.keys(g).filter((k) => k.indexOf(avant) === 0).forEach((k) => { g['h2024_' + k.substring(avant.length)] = g[k]; delete g[k]; });
                g.trimestre = 'h2024';
            });
            window.CodexData.chargerDepuisFichier = async () => doc;
            window.CodexData.verifierIntegrite = async () => ({ valide: true, hashAttendu: 'sceau-fictif' });
            await window.ComparateurTrimestres._recevoirUnFichier({ name: 'fictif.json' });
        });
        await page.selectOption('[data-ct-source="1"]', 'fichier:sceau-fictif');
        await page.waitForFunction(() => { const c = window.ComparateurTrimestres._etat().calculs; return c.length === 2 && c.every((x) => x.etat === 'pret'); });
        // Choisi en deuxième, l'hiver 2024 passe à gauche : la démo n'a pas de session lisible, elle va à la fin.
        expect((await etat(page)).colonnes.map((c) => c.source)).toEqual(['fichier:sceau-fictif', 'trimestre:demo']);

        await aller(page, 'objets');
        const cases = page.locator('[data-ct-paire-choisie]');
        const n = await cases.count();
        expect(n).toBeGreaterThan(1);
        await expect(page.locator('[data-ct-paire-choisie]:checked')).toHaveCount(n);
        const laissee = await cases.nth(0).getAttribute('value');
        await cases.nth(0).uncheck();
        const avant = await photoDuStockage(page);
        await page.click('[data-ct-action="confirmer-paires"]');
        const gardees = Object.keys(await page.evaluate(() => window.ComparaisonAjouts.lire().paires));
        expect(gardees.length).toBe(n - 1);
        expect(gardees).not.toContain(laissee);
        expect(clesChangees(avant, await photoDuStockage(page))).toEqual([CLE]);
        await expect(etape(page, 'objets')).toHaveClass(/bc-complet/);
        await expect(page.locator('#comptri-corps')).toContainText('Rien à confirmer.');
    });

    for (const largeur of [820, 1180]) {
        for (const clair of [false, true]) {
            test('critère 7 : à ' + largeur + ' px, en ' + (clair ? 'clair' : 'sombre') + ', aucune étape ne déborde et chaque contrôle se touche', async ({ page }) => {
                await entrerDansLaDemo(page, largeur);
                await preparerLesEchelles(page, { plage: largeur === 820 });
                await page.evaluate((clair) => document.body.classList.toggle('mode-clair', clair), clair);
                await ouvrir(page);
                await parLesGroupes(page);
                for (const id of ['comparer', 'seuils', 'objets', 'resultat']) {
                    await aller(page, id);
                    const mesure = await page.evaluate(() => {
                        const corps = document.getElementById('comptri-corps');
                        const frise = document.getElementById('comptri-etapes');
                        const petits = Array.from(corps.querySelectorAll('button, select, input[type="text"], label.comptri-groupe'))
                            // 44 px, et 32 px dans un tableau : la règle « hauteur des contrôles » de styles.css (25 déc. 2026).
                            .filter((e) => e.getBoundingClientRect().height < (e.closest('table') ? 31.5 : 43.5)).map((e) => Math.round(e.getBoundingClientRect().height) + ' ' + getComputedStyle(e).minHeight + ' ' + e.outerHTML.slice(0, 120));
                        // Le contraste de chaque texte sur le premier fond opaque de ses ancêtres.
                        const lire = (c) => (c.match(/[\d.]+/g) || []).map(Number);
                        const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
                        const fond = (e) => { for (let x = e; x; x = x.parentElement) { const c = lire(getComputedStyle(x).backgroundColor); if (c.length === 3 || c[3] === 1) return c; } return null; };
                        const pales = [];
                        corps.querySelectorAll('.comptri-aide, .comptri-bloc-titre, .comptri-signal, .comptri-seuils-lus, .comptri-raisons li, .comptri-refus, .comptri-fait, legend, .comptri-etape-titre, .comptri-echelles li').forEach((e) => {
                            const f = fond(e); if (!f) return;
                            const a = lum(lire(getComputedStyle(e).color)), b = lum(f);
                            const r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
                            if (r < 4.5) pales.push(e.className + ' ' + r.toFixed(2));
                        });
                        return {
                            deborde: document.documentElement.scrollWidth > window.innerWidth + 1,
                            corpsDeborde: corps.scrollWidth > corps.clientWidth + 1, friseDeborde: frise.scrollWidth > frise.clientWidth + 1, petits, pales
                        };
                    });
                    expect(mesure, id).toEqual({ deborde: false, corpsDeborde: false, friseDeborde: false, petits: [], pales: [] });
                    if (process.env.CAPTURES) {   // pour une relecture à l'œil : CAPTURES=<dossier>
                        await page.setViewportSize({ width: largeur, height: 1250 });
                        await page.evaluate(() => window.scrollTo(0, 0));
                        await page.screenshot({ path: process.env.CAPTURES + '/' + largeur + '-' + (clair ? 'clair' : 'sombre') + '-' + id + '.png' });
                        await page.setViewportSize({ width: largeur, height: 820 });
                    }
                }
            });
        }
    }
});
