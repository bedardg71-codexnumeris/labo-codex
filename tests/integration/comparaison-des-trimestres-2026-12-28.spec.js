import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { explorerSeul } from './harness/entree-demo-de-banc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// LABO › COMPARAISON, LE MODE « DES TRIMESTRES » (28 déc. 2026).
// Consigne : plans de travail/CONSIGNE-2026-12-28-ecran-comparaison-des-trimestres.md (§ 3, critères de réussite).
// Tout se joue dans la démo (données fictives) : ses deux groupes deviennent des colonnes.

const GROUPES = [
    { gc: 'GC_DEMO', pratique: 'demo-std-litt', cleGroupe: 'trimestre:demo#GC_DEMO' },
    { gc: 'GC_DEMO_STD', pratique: 'demo-cib-litt', cleGroupe: 'trimestre:demo#GC_DEMO_STD' }
];

async function entrerDansLaDemo(page, largeur) {
    await page.setViewportSize({ width: largeur || 1180, height: 820 });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.click('#entete-menu-bouton');
    await page.click('#menu-demo-explorer');
    await expect(page.locator('body')).toHaveClass(/mode-demo/, { timeout: 30000 });
    await explorerSeul(page);
}

async function ouvrirLaComparaison(page) {
    await page.evaluate(() => { window.afficherSection('labo'); window.afficherSousSection('labo-comparateur'); });
    await page.waitForSelector('#labo-comparateur [data-comparaison-mode="trimestres"]');
}

/** Passe au mode « Des trimestres » et attend que la première colonne (le trimestre ouvert) ait sa médiane. */
async function ouvrirLesTrimestres(page) {
    await ouvrirLaComparaison(page);
    await page.click('[data-comparaison-mode="trimestres"]');
    await page.click('#comptri-etapes [data-etape="resultat"]');   // 29 déc. : le parcours assisté, le tableau est à la dernière étape
    await page.waitForSelector('.comptri-ligne-mediane .comparateur-note', { timeout: 30000 });
}

/** Règle une colonne : la démo, et le seul groupe voulu. */
async function reglerLaColonne(page, i, cleGroupe) {
    await page.selectOption('[data-ct-source="' + i + '"]', 'trimestre:demo');
    await expect(page.locator('[data-ct-groupe="' + i + '"]')).toHaveCount(2, { timeout: 30000 });
    const cases = page.locator('[data-ct-groupe="' + i + '"]');
    for (let k = 0; k < 2; k++) {
        const c = cases.nth(k);
        if ((await c.getAttribute('value')) === cleGroupe) await c.check(); else await c.uncheck();
    }
    await page.waitForFunction(({ i, cleGroupe }) => {
        const e = window.ComparateurTrimestres._etat();
        return e.colonnes[i].groupes.join() === cleGroupe && e.calculs[i] && e.calculs[i].etat === 'pret';
    }, { i, cleGroupe });
}

/** Tout ce que l'appareil garde (toutes les clés de la base), en un texte. */
async function photoDuStockage(page) {
    return page.evaluate(async () => {
        const noms = (await db.keys()).slice().sort();
        return JSON.stringify(noms.map((k) => [k, db.getSync(k, null)]));
    });
}

test.describe('Labo › Comparaison, le mode « Des trimestres »', () => {
    test.describe.configure({ timeout: 90000 });

    test('critères 1 et 6 : les deux groupes de la démo en colonnes rendent les comptes de l’application, sans rien écrire', async ({ page }) => {
        await entrerDansLaDemo(page);
        // Ce que l'application calcule, groupe par groupe, par ses propres lecteurs.
        const app = await page.evaluate(async (GROUPES) => {
            const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
            const sortie = {};
            for (const g of GROUPES) {
                await window.changerGroupeCoursActifV2(g.gc);
                await attendre(1200);
                const eleves = (obtenirDonneesSelonMode('groupeEtudiants') || []).map((e) => e.da);
                const notes = [];
                let nonConstructibles = 0;
                const objets = {};
                eleves.forEach((da) => {
                    const r = simulerIndices(da, g.pratique);
                    if (r && r.noteConstructible) notes.push(r.P); else nonConstructibles++;
                    lireObjetSuivi(da).objets.forEach((o) => {
                        objets[o.id] = objets[o.id] || { defi: 0, progression: 0, force: 0, sansRepere: 0 };
                        objets[o.id][o.etat]++;
                    });
                });
                notes.sort((a, b) => a - b);
                sortie[g.gc] = { eleves: eleves.length, notes, nonConstructibles, objets };
            }
            return sortie;
        }, GROUPES);
        expect(app.GC_DEMO.eleves).toBe(10);
        expect(app.GC_DEMO.notes.length).toBeGreaterThan(0);

        const avant = await photoDuStockage(page);
        await ouvrirLesTrimestres(page);
        await reglerLaColonne(page, 0, GROUPES[0].cleGroupe);
        await reglerLaColonne(page, 1, GROUPES[1].cleGroupe);
        const calculs = await page.evaluate(() => window.ComparateurTrimestres._etat().calculs);

        GROUPES.forEach((g, i) => {
            const a = app[g.gc];
            const r = calculs[i].resume;
            expect(r.eleves, g.gc).toBe(a.eleves);
            expect(r.notes.constructibles).toBe(a.notes.length);
            expect(r.notes.nonConstructibles).toBe(a.nonConstructibles);
            expect(r.notes.min).toBe(a.notes[0]);
            expect(r.notes.max).toBe(a.notes[a.notes.length - 1]);
            const m = Math.floor(a.notes.length / 2);
            expect(r.notes.mediane).toBe(a.notes.length % 2 ? a.notes[m] : (a.notes[m - 1] + a.notes[m]) / 2);
            // Les mêmes objets suivis, et pour chacun le même nombre d'élèves dans chaque état.
            expect(Object.fromEntries(r.objets.map((o) => [o.id, o.comptes]))).toEqual(a.objets);
        });
        // La fiche des six paramètres est remplie depuis la pratique réelle de chaque colonne.
        await expect(page.locator('.comptri-ligne-pratique td').nth(0)).toHaveText('Hybride (démo)');
        await expect(page.locator('.comptri-ligne-pratique td').nth(1)).toHaveText('Par standards (démo)');
        await expect(page.locator('.comptri-table .comparateur-parametre-tete').first()).toContainText('Objet');
        await expect(page.locator('.comptri-table')).toContainText('Couvert (la note se rapporte aux cibles)');

        // Critère 6 : rien n'a été écrit, dans aucune clé de l'appareil (celles du trimestre comprises).
        expect(await photoDuStockage(page)).toBe(avant);
    });

    test('critère 2 : aucun nom ni aucun DA de la démo dans le mode, ni aucun identifiant ou surnom du fichier', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLesTrimestres(page);
        await reglerLaColonne(page, 0, GROUPES[0].cleGroupe);
        await reglerLaColonne(page, 1, GROUPES[1].cleGroupe);
        const lu = await page.evaluate(() => {
            const eleves = db.getSync('demo_groupeEtudiants', []) || [];
            const hote = document.getElementById('labo-comparateur');
            return {
                identites: eleves.map((e) => ({ da: String(e.da), nom: String(e.nom || ''), prenom: String(e.prenom || '') })),
                html: hote.innerHTML, texte: hote.innerText
            };
        });
        expect(lu.identites.length).toBeGreaterThanOrEqual(20);
        const sansAccent = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const texte = sansAccent(lu.texte);
        lu.identites.forEach((e) => {
            expect(lu.html, 'DA').not.toContain(e.da);
            // Le nom de famille, et le prénom suivi du nom : en mots entiers.
            [e.nom, e.prenom + ' ' + e.nom].filter((t) => t.trim().length > 2).forEach((t) => {
                expect(new RegExp('(^|[^a-z])' + sansAccent(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z]|$)').test(texte), t).toBe(false);
            });
        });
        // Ni l'identifiant au hasard d'un élève (« E- » et huit lettres), ni une ligne par élève.
        expect(lu.html).not.toMatch(/E-[A-Z]{8}/);
        expect(await page.locator('#labo-comparateur [data-profil-da]').count()).toBe(0);
    });

    test('critère 4 : deux groupes de pratiques différentes ne se réunissent pas, et la raison est dite', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLesTrimestres(page);
        await reglerLaColonne(page, 0, GROUPES[0].cleGroupe);
        await page.locator('[data-ct-groupe="0"][value="' + GROUPES[1].cleGroupe + '"]').click();
        await expect(page.locator('.comptri-refus')).toHaveText(/Réunion refusée : ces groupes n’ont pas (le même cours|la même pratique)\./);
        const etat = await page.evaluate(() => window.ComparateurTrimestres._etat());
        expect(etat.colonnes[0].groupes).toEqual([GROUPES[0].cleGroupe]);
        expect(etat.calculs[0].resume.eleves).toBe(10);
        await expect(page.locator('[data-ct-groupe="0"][value="' + GROUPES[1].cleGroupe + '"]')).not.toBeChecked();
    });

    for (const largeur of [820, 1000]) {
        test('critère 5 : quatre colonnes à ' + largeur + ' px, la page ne déborde pas et les libellés restent fixes', async ({ page }) => {
            await entrerDansLaDemo(page, largeur);
            await ouvrirLesTrimestres(page);
            await page.click('[data-ct-action="ajouter"]');
            await page.click('[data-ct-action="ajouter"]');
            await expect(page.locator('[data-ct-action="ajouter"]')).toHaveCount(0);   // quatre, pas une de plus
            for (let i = 0; i < 4; i++) await reglerLaColonne(page, i, GROUPES[i % 2].cleGroupe);
            const mesure = await page.evaluate(async () => {
                const zone = document.querySelector('.comptri-defilement');
                const libelle = document.querySelector('.comptri-ligne-mediane .comptri-libelle');
                const derniere = document.querySelectorAll('.comptri-ligne-mediane td')[3];
                zone.scrollLeft = 0;   // cocher une case de la quatrième colonne a pu faire défiler la zone
                const gaucheAvant = libelle.getBoundingClientRect().left;
                const derniereAvant = derniere.getBoundingClientRect().left;
                zone.scrollLeft = zone.scrollWidth;
                await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
                return {
                    pageDeborde: document.documentElement.scrollWidth > window.innerWidth + 1,
                    zoneDefile: zone.scrollWidth > zone.clientWidth + 1,
                    defilee: zone.scrollLeft,
                    libelleBouge: Math.abs(libelle.getBoundingClientRect().left - gaucheAvant),
                    derniereBouge: derniereAvant - derniere.getBoundingClientRect().left,
                    derniereVisible: derniere.getBoundingClientRect().right <= window.innerWidth + 1
                };
            });
            expect(mesure.pageDeborde).toBe(false);
            expect(mesure.zoneDefile).toBe(true);
            expect(mesure.defilee).toBeGreaterThan(0);
            expect(mesure.libelleBouge).toBeLessThan(1);
            expect(mesure.derniereBouge).toBeGreaterThan(0);
            expect(mesure.derniereVisible).toBe(true);
        });
    }

    test('critère 7 : le mode « Des pratiques » rend ce qu’il rendait, au caractère près', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLaComparaison(page);
        await page.waitForSelector('#comparateur-matrice table');
        const avec = await page.evaluate(() => {
            const hote = document.getElementById('labo-comparateur');
            const modes = hote.querySelector('.comparaison-modes');
            return { html: hote.innerHTML.replace(modes.outerHTML, ''), csv: window._comparateurGenererCSV(), choix: modes.querySelector('[aria-pressed="true"]').getAttribute('data-comparaison-mode') };
        });
        expect(avec.choix).toBe('pratiques');
        // L'écran d'avant le lot : le même module, sans celui des trimestres (aucun choix de mode ne paraît).
        const sans = await page.evaluate(async () => {
            const garde = window.ComparateurTrimestres;
            delete window.ComparateurTrimestres;
            try {
                window.initialiserComparateurPratiques();
                const hote = document.getElementById('labo-comparateur');
                return { html: hote.innerHTML, csv: window._comparateurGenererCSV(), choix: hote.querySelectorAll('.comparaison-modes').length };
            } finally { window.ComparateurTrimestres = garde; window.initialiserComparateurPratiques(); }
        });
        expect(sans.choix).toBe(0);
        expect(sans.html.length).toBeGreaterThan(2000);
        expect(avec.html).toBe(sans.html);
        expect(avec.csv).toBe(sans.csv);
        // Un aller-retour par « Des trimestres » ne change rien non plus.
        await page.click('[data-comparaison-mode="trimestres"]');
        await page.waitForSelector('#comptri-etapes .bc-etape');
        await page.click('[data-comparaison-mode="pratiques"]');
        await page.waitForSelector('#comparateur-matrice table');
        const retour = await page.evaluate(() => {
            const hote = document.getElementById('labo-comparateur');
            return hote.innerHTML.replace(hote.querySelector('.comparaison-modes').outerHTML, '');
        });
        expect(retour).toBe(sans.html);
    });
});
