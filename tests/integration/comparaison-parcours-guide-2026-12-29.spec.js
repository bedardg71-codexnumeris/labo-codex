import { test, expect } from '@playwright/test';
import {
    CLE, HYBRIDE, STANDARDS, entrerDansLaDemo, ouvrirLeParcours, attendreLesColonnes, continuer, etat, gardes, lots, poser,
    photoDuStockage, clesChangees, preparerLesEchelles, chargerUnFichierFictif
} from './harness/parcours-de-comparaison.js';

// LABO › COMPARAISON, « DES GROUPES » : LE PARCOURS « PRÉPARER LA COMPARAISON » (29 déc. 2026).
// Consigne : plans de travail/CONSIGNE-2026-12-29-comparaison-parcours-guide.md (§ 4, critères 1 à 9).
// Tout se joue dans la démo (données fictives) ; ses évaluations sont réglées sur des échelles fictives au départ.

const corps = (page) => page.locator('#comptri-corps');
const suite = (page) => page.locator('[data-ct-action="parcours-continuer"]');
const titre = (page) => page.locator('.comptri-etape-titre');

async function seulementLesStandards(page) {
    await page.locator('[data-ct-groupe="0"][value="' + HYBRIDE + '"]').uncheck();
    await page.locator('[data-ct-groupe="0"][value="' + STANDARDS + '"]').check();
    await attendreLesColonnes(page);
}

test.describe('Labo › Comparaison, « Des groupes » : le parcours « Préparer la comparaison »', () => {
    test.describe.configure({ timeout: 90000 });

    test('critères 1 et 7 : deux échelles citées sans seuils, une seule réponse ; la troisième, que rien ne cite, n’est pas nommée ; seule la clé des ajouts change', async ({ page }) => {
        await entrerDansLaDemo(page);
        const codes = await preparerLesEchelles(page);
        await ouvrirLeParcours(page);
        // Le problème vécu : des critères « sans repère » faute de seuils.
        expect((await etat(page)).calculs[0].resume.objets.some((o) => o.raisons['echelle-sans-reperes'] > 0)).toBe(true);
        const avant = await photoDuStockage(page);
        await continuer(page);
        await expect(lots(page)).toHaveCount(1);
        await expect(lots(page)).toContainText('2 échelles qui ont les mêmes niveaux');
        await expect(lots(page)).toContainText(/Fictive un\s: \d+ évaluations/);
        await expect(lots(page)).toContainText(/Fictive deux\s: \d+ évaluations/);
        await expect(corps(page)).not.toContainText('Fictive trois');
        // Rien n'est posé d'office, et une réponse à moitié donnée n'est pas gardée.
        await expect(page.locator('.comptri-niveau[aria-pressed="true"]')).toHaveCount(0);
        await expect(suite(page)).toBeDisabled();
        await page.locator('[data-ct-seuil="suffisance"]').nth(1).click();
        await expect(suite(page)).toBeDisabled();
        expect((await gardes(page)).seuils).toEqual({});

        await poser(page, 0, codes[1], codes[codes.length - 1]);
        await expect(suite(page)).toBeEnabled();
        expect(Object.keys((await gardes(page)).seuils).sort()).toEqual(['trimestre:demo|FICTIVE_1', 'trimestre:demo|FICTIVE_2']);
        const objets = (await etat(page)).calculs[0].resume.objets;
        expect(objets.length).toBeGreaterThan(0);
        objets.forEach((o) => expect(o.raisons['echelle-sans-reperes'], o.nom).toBeUndefined());
        await continuer(page);
        await continuer(page);
        await expect(titre(page)).toContainText('Ta comparaison est prête');
        await expect(corps(page)).toContainText('« Fictive un », la plus citée.');
        await page.click('[data-ct-action="parcours-voir"]');
        await expect(page.locator('.comptri-table')).toBeVisible();
        await expect(page.locator('[data-raison="echelle-sans-reperes"]')).toHaveCount(0);
        expect(clesChangees(avant, await photoDuStockage(page))).toEqual([CLE]);
    });

    test('critère 2 : deux échelles aux niveaux différents demandent deux réponses ; répondre à l’une ne pose rien sur l’autre', async ({ page }) => {
        await entrerDansLaDemo(page);
        const codes = await preparerLesEchelles(page, { plage: true });
        await ouvrirLeParcours(page);
        await continuer(page);
        await expect(lots(page)).toHaveCount(2);
        await poser(page, 0, codes[1], codes[3]);
        expect(Object.keys((await gardes(page)).seuils).length).toBe(1);
        await expect(lots(page).nth(1).locator('.comptri-niveau[aria-pressed="true"]')).toHaveCount(0);
        await expect(suite(page)).toBeDisabled();
        // Laisser la seconde sans repère est une réponse : elle ne s'écrit pas, et la vérification la redit.
        await lots(page).nth(1).locator('[data-ct-action="parcours-laisser"]').click();
        expect(Object.keys((await gardes(page)).seuils).length).toBe(1);
        await continuer(page);
        await continuer(page);
        await expect(titre(page)).toHaveText(/Ta comparaison est prête, avec (une|des) réserves?/);
        await expect(corps(page)).toContainText('laissé sans repère');
        await expect(corps(page)).toContainText('L’échelle n’a pas ses deux seuils');
    });

    test('critère 3 : une échelle introuvable et une échelle à un seul seuil sont dites, chacune avec son compte', async ({ page }) => {
        await entrerDansLaDemo(page);
        await preparerLesEchelles(page, { absente: true, partielle: true });
        await ouvrirLeParcours(page);
        await continuer(page);
        await expect(lots(page)).toHaveCount(0);
        const nombres = await page.evaluate(() => {
            const evs = db.getSync('demo_evaluationsSauvegardees', []);
            const doc = window.ComparateurTrimestres._etat();
            return { total: evs.length, colonnes: doc.colonnes.length };
        });
        const introuvable = page.locator('.comptri-constat', { hasText: 'Une échelle citée est introuvable' });
        const partielle = page.locator('.comptri-constat', { hasText: '« Fictive un » n’a qu’un des deux seuils' });
        const compte = async (l) => Number(/(\d+) évaluation/.exec(await l.innerText())[1]);
        expect(await compte(introuvable)).toBeGreaterThan(0);
        expect(await compte(partielle)).toBeGreaterThan(0);
        expect(await compte(introuvable) + await compte(partielle)).toBeLessThanOrEqual(nombres.total);
        await continuer(page);
        await continuer(page);
        await expect(introuvable).toHaveCount(1);
        await expect(partielle).toHaveCount(1);
        await expect(page.locator('.comptri-constat', { hasText: 'Sans repère, Démonstration' })).toContainText(/Structure \(\d+ élèves?\)/);
    });

    test('critère 4 : deux groupes d’un même trimestre ont chacun leur colonne', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLeParcours(page);
        await page.click('[data-ct-facon="groupes"]');
        await page.waitForFunction(() => { const e = window.ComparateurTrimestres._etat(); return e.colonnes.length === 2 && e.calculs.every((c) => c.etat === 'pret'); });
        expect((await etat(page)).colonnes.map((c) => c.groupes)).toEqual([[HYBRIDE], [STANDARDS]]);
        await expect(page.locator('[data-ct-source-commune]')).toHaveValue('trimestre:demo');
    });

    test('critère 4 : trois colonnes, une paire que deux autres entraînent n’est pas demandée, et tout s’aligne d’un geste', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLeParcours(page);
        const b = await chargerUnFichierFictif(page, 'sceau-b', 'GC_DEMO', '_b');
        const c = await chargerUnFichierFictif(page, 'sceau-c', 'GC_DEMO', '_c');
        await page.click('[data-ct-action="ajouter"]');
        await page.selectOption('[data-ct-source="1"]', b);
        await page.selectOption('[data-ct-source="2"]', c);
        await page.waitForFunction(() => window.ComparateurTrimestres._etat().calculs.every((x) => x.etat === 'pret'));
        await continuer(page);
        const laisser = page.locator('[data-ct-action="parcours-laisser"]');
        while (await laisser.count() > 0) await laisser.first().click();
        await continuer(page);
        // Un objectif de la carte d'alignement a gardé son identifiant : il s'aligne d'office, rien n'est demandé pour lui.
        const lus = (await etat(page)).calculs[0].resume.objets;
        const objets = lus.length;
        const demandes = lus.filter((o) => o.origines.length > 0).length;
        expect(demandes).toBeGreaterThan(1);
        await expect(page.locator('[data-ct-paire-cochee]')).toHaveCount(demandes * 2);   // et non trois par critère
        const avant = await photoDuStockage(page);
        await expect(suite(page)).toHaveText('Confirmer ces ' + (demandes * 2) + ' critères');
        await continuer(page);
        expect(clesChangees(avant, await photoDuStockage(page))).toEqual([CLE]);
        await page.click('[data-ct-action="parcours-voir"]');
        await expect(page.locator('.comptri-ligne-objet')).toHaveCount(objets);
        await expect(page.locator('.comptri-table')).not.toContainText('Sans vis-à-vis');
    });

    test('critère 5 : une pratique par cibles demande les seuils de SON échelle, et parle de cibles', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLeParcours(page);
        await seulementLesStandards(page);
        await continuer(page);
        await expect(lots(page)).toHaveCount(1);
        await expect(lots(page)).toContainText('l’échelle de la pratique');
        const codes = await page.locator('[data-ct-seuil="suffisance"]').evaluateAll((l) => l.map((x) => x.getAttribute('data-ct-code')));
        await poser(page, 0, codes[2], codes[3]);
        await expect(page.locator('#comptri-etapes')).toContainText('Cibles');
        const r = (await etat(page)).calculs[0].resume;
        expect(r.mode).toBe('cibles');
        r.objets.forEach((o) => expect(o.raisons['echelle-sans-reperes'], o.nom).toBeUndefined());
        expect(r.objets.some((o) => o.comptes.defi + o.comptes.progression + o.comptes.force > 0)).toBe(true);
        expect(r.zones.comptes.sansRepere).toBe(0);
    });

    test('critère 6 : ce qui était gardé avant le parcours n’est pas redemandé', async ({ page }) => {
        await entrerDansLaDemo(page);
        const codes = await preparerLesEchelles(page);
        // La clé telle que la 1.310.0 l'écrivait, posée sans passer par le parcours.
        await page.evaluate(({ codes, CLE }) => {
            const s = { suffisance: codes[1], maitrise: codes[3], date: '2026-12-28' };
            db.setSync(CLE, { version: 1, echelles: {}, seuils: { 'trimestre:demo|FICTIVE_1': s, 'trimestre:demo|FICTIVE_2': s }, notes: {}, paires: {} });
        }, { codes, CLE });
        const avant = await photoDuStockage(page);
        await ouvrirLeParcours(page);
        await expect(page.locator('#comptri-etapes')).not.toContainText('à poser');
        await continuer(page);
        await expect(suite(page)).toBeEnabled();
        await expect(lots(page)).toHaveCount(1);
        await expect(lots(page)).toContainText('Ajouté après coup, le 28 décembre 2026.');
        await page.click('[data-ct-action="parcours-voir"]');
        await expect(page.locator('.comptri-ligne-echelle td').first()).toContainText('Seuils posés ici. Ajouté après coup, le 28 décembre 2026.');
        // Les groupes comparés se gardent (une famille de plus) ; ce qui était là n'a pas bougé.
        // L'écriture suit l'affichage du tableau : on attend qu'elle soit faite, et l'échec nomme toute clé en trop.
        await expect.poll(async () => clesChangees(avant, await photoDuStockage(page)), { message: 'les clés changées depuis l’ouverture du parcours' }).toEqual([CLE]);
        const s = { suffisance: codes[1], maitrise: codes[3], date: '2026-12-28' };
        expect((await gardes(page)).seuils).toEqual({ 'trimestre:demo|FICTIVE_1': s, 'trimestre:demo|FICTIVE_2': s });
    });

    test('critère 8 : la chaîne d’étapes masquée, le parcours se fait quand même', async ({ page }) => {
        await entrerDansLaDemo(page);
        const codes = await preparerLesEchelles(page);
        await page.evaluate(() => window.ChaineEtapes.afficherToutes(false));
        await ouvrirLeParcours(page);
        await expect(page.locator('#comptri-etapes .bc-etape').first()).toBeHidden();
        await continuer(page);
        await poser(page, 0, codes[1], codes[3]);
        await continuer(page);
        await page.click('[data-ct-action="parcours-retour"]');
        await expect(lots(page)).toHaveCount(1);
        await continuer(page);
        await continuer(page);
        await page.click('[data-ct-action="parcours-voir"]');
        await expect(page.locator('.comptri-table')).toBeVisible();
        await page.click('[data-ct-action="parcours-ouvrir"]');
        await expect(titre(page)).toContainText('Que veux-tu comparer');
    });

    for (const largeur of [820, 1180]) {
        for (const mode of ['clair', 'sombre']) {
            test('critère 9 : ' + largeur + ' px, mode ' + mode + ' : ni débordement, ni cible tactile sous 44 px, ni texte pâle', async ({ page }) => {
                await entrerDansLaDemo(page, largeur);
                await page.evaluate((m) => { document.body.classList.toggle('mode-clair', m === 'clair'); document.body.classList.toggle('mode-sombre', m === 'sombre'); }, mode);
                const codes = await preparerLesEchelles(page, { plage: true });
                await ouvrirLeParcours(page);
                const mesurer = async (ou) => {
                    const m = await page.evaluate(() => {
                        const hote = document.getElementById('comparaison-trimestres-hote');
                        const cibles = Array.from(hote.querySelectorAll('button, select, input[type="checkbox"]')).map((b) => (b.type === 'checkbox' ? b.closest('label') : b));
                        const petites = cibles.map((b) => ({ t: b.textContent.trim().slice(0, 30), r: b.getBoundingClientRect() })).filter((x) => x.r.width > 0 && (x.r.height < 43.5 || x.r.width < 43.5)).map((x) => x.t);
                        const lum = (c) => { const v = c.map((n) => { n /= 255; return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
                        const rgba = (s) => { const n = (s.match(/[\d.]+/g) || []).map(Number); return n.length === 3 ? n.concat(1) : n; };
                        const fond = (e) => { for (let x = e; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c.length === 4 && c[3] === 1) return c.slice(0, 3); } return [255, 255, 255]; };
                        const pales = Array.from(document.querySelectorAll('#comptri-corps *')).filter((e) => e.offsetParent && !e.closest(':disabled') && e.tagName !== 'OPTION'
                            && Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => {
                            const a = lum(rgba(getComputedStyle(e).color).slice(0, 3)), b = lum(fond(e));
                            return { t: e.textContent.trim().slice(0, 40), c: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
                        }).filter((x) => x.c < 4.5);
                        return { deborde: document.documentElement.scrollWidth > window.innerWidth + 1, petites, pales };
                    });
                    expect(m, ou).toEqual({ deborde: false, petites: [], pales: [] });
                };
                await mesurer('groupes');
                await continuer(page);
                await mesurer('seuils, sans réponse');
                await poser(page, 0, codes[1], codes[3]);
                await lots(page).nth(1).locator('[data-ct-action="parcours-laisser"]').click();
                await mesurer('seuils, répondus');
                await continuer(page);
                await mesurer('critères');
                await continuer(page);
                await mesurer('vérification');
            });
        }
    }

    test('critère 9 : au clavier, d’un bout à l’autre, et le titre de l’étape reçoit le focus', async ({ page }) => {
        await entrerDansLaDemo(page);
        const codes = await preparerLesEchelles(page);
        await ouvrirLeParcours(page);
        const parLeClavier = async (selecteur, touche) => { await page.locator(selecteur).first().focus(); await page.keyboard.press(touche); };
        await parLeClavier('[data-ct-action="parcours-continuer"]', 'Enter');
        await expect(titre(page)).toBeFocused();
        await parLeClavier('[data-ct-seuil="suffisance"][data-ct-code="' + codes[1] + '"]', 'Space');
        // Le nouveau dessin ne fait pas perdre sa place au clavier.
        await expect(page.locator('[data-ct-seuil="suffisance"][data-ct-code="' + codes[1] + '"]')).toBeFocused();
        await parLeClavier('[data-ct-seuil="maitrise"][data-ct-code="' + codes[3] + '"]', 'Space');
        await parLeClavier('[data-ct-action="parcours-continuer"]', 'Enter');
        await expect(titre(page)).toBeFocused();
        await parLeClavier('[data-ct-action="parcours-continuer"]', 'Enter');
        await expect(titre(page)).toBeFocused();
        await parLeClavier('[data-ct-action="parcours-voir"]', 'Enter');
        await expect(page.locator('#comptri-titre')).toBeFocused();
    });

    test('les groupes comparés reviennent à la visite suivante ; ce qui n’est plus là est laissé de côté', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLeParcours(page);
        const avant = await photoDuStockage(page);
        await page.click('[data-ct-facon="groupes"]');
        await page.waitForFunction(() => { const e = window.ComparateurTrimestres._etat(); return e.colonnes.length === 2 && e.calculs.every((c) => c.etat === 'pret'); });
        expect(clesChangees(avant, await photoDuStockage(page))).toEqual([]);   // rien tant que l'étape est ouverte
        await continuer(page);
        expect(clesChangees(avant, await photoDuStockage(page))).toEqual([CLE]);
        const nouvelleVisite = async () => {
            await page.click('[data-comparaison-mode="pratiques"]');
            await page.evaluate(() => window.ComparateurTrimestres._oublier());
            await ouvrirLeParcours(page);
            const e = await etat(page);
            return { facon: e.parcours.facon, etape: e.parcours.etape, groupes: e.colonnes.map((c) => c.groupes), sources: e.colonnes.map((c) => c.source) };
        };
        expect(await nouvelleVisite()).toEqual({ facon: 'groupes', etape: 'groupes', groupes: [[HYBRIDE], [STANDARDS]], sources: ['trimestre:demo', 'trimestre:demo'] });

        // Un groupe disparu, un trimestre supprimé, un fichier non chargé : ignorés, sans erreur.
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        await page.evaluate(({ HYBRIDE }) => window.ComparaisonAjouts.garder('colonnes', 'demo', { facon: 'trimestres', liste: [
            { source: 'trimestre:demo', groupes: [HYBRIDE, 'trimestre:demo#PARTI'] }, { source: 'trimestre:z1999', groupes: ['x'] }, { source: 'fichier:absent', groupes: ['y'] }
        ] }), { HYBRIDE });
        expect(await nouvelleVisite()).toEqual({ facon: 'trimestres', etape: 'groupes', groupes: [[HYBRIDE]], sources: ['trimestre:demo'] });
        // Le choix fait hors de la démo n'est pas celui de la démo.
        expect(Object.keys((await gardes(page)).colonnes)).toEqual(['demo']);
        expect(erreurs).toEqual([]);
    });

    test('« Reprendre les seuils » : la réponse d’une échelle aux mêmes niveaux s’offre, et ne se pose que sur demande', async ({ page }) => {
        await entrerDansLaDemo(page);
        const codes = await preparerLesEchelles(page);
        await page.evaluate(({ codes, CLE }) => {
            db.setSync(CLE, { version: 1, echelles: {}, seuils: { 'trimestre:demo|FICTIVE_1': { suffisance: codes[1], maitrise: codes[3], date: '2026-12-28' } }, notes: {}, paires: {} });
        }, { codes, CLE });
        await ouvrirLeParcours(page);
        await continuer(page);
        await expect(lots(page)).toHaveCount(2);
        await expect(suite(page)).toBeDisabled();
        await page.locator('[data-ct-action="parcours-reprise"]', { hasText: 'Reprendre les seuils de « Fictive un »' }).click();
        await expect(lots(page)).toHaveCount(1);
        const s = (await gardes(page)).seuils;
        expect([s['trimestre:demo|FICTIVE_2'].suffisance, s['trimestre:demo|FICTIVE_2'].maitrise]).toEqual([codes[1], codes[3]].map((c) => c.toUpperCase()));
    });
});

/*
 * CONTRE-ÉPREUVES (29 déc. 2026, Chromium du nuage, jouées dans une copie du dépôt ; chacune a rougi)
 * 1. Les échelles de mêmes niveaux ne sont plus réunies ; la raison d'un objet n'est plus comptée : critères 1 et 7.
 * 2. `lotsSansSeuils` ne compare plus les niveaux : critère 2.      3. « introuvable » n'est plus dite : critère 3.
 * 4. Un seul groupe pris d'office ; toutes les paires demandées : les deux critères 4.
 * 5. L'échelle de la pratique n'est pas lue en mode cibles : critère 5.
 * 6. `_reponseDe` ignore les seuils gardés : critère 6.             7. Une réponse à moitié donnée s'écrit : critère 7.
 * 8. « Retour » retiré : critère 8.
 * 9. Une cible à 30 px ; le focus ne va plus au titre ; le focus perdu au dessin suivant : critère 9.
 * 10. « Reprendre » laisse le lot au lieu de le poser : « Reprendre les seuils ».
 * 11. Groupes jamais gardés ; gardés dès l'étape ouverte ; un groupe disparu ou une source absente repris ; la démo confondue
 *     avec le reste : « les groupes comparés reviennent ». Une lecture périmée qui vide la colonne : D13 du banc des ajouts.
 */
