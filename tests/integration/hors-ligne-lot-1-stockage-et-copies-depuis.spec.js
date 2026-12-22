import { test, expect } from '@playwright/test';
import { ouvrirEspaceVide, peuplerUnTrimestreReel, HORLOGE } from './harness/deux-temps-de-banc.js';

// =======================================================================
// HORS LIGNE, LOT 1, PARTIE B — « STOCKAGE PROTÉGÉ » (Q8) ET LES COPIES ÉVALUÉES DEPUIS LE CODEX (Q9)
// =======================================================================
// Consigne : `plans de travail/CONSIGNE-2026-12-20-hors-ligne-lot-1.md`. Rapport :
// `plans de travail/RAPPORT-2026-12-21-hors-ligne-lot-1.md`. 21 décembre 2026.
//
// Q8 : une ligne de plus dans l'encadré « Espace de stockage », sous « Rangement » : l'état LU par
//      `navigator.storage.persisted()`, sans jamais appeler `persist()`. API absente : pas de ligne.
// Q9 : dans le menu du codex, sous « Ton codex n'a pas tes derniers changements », le nombre
//      d'évaluations écrites depuis le dernier codex, pour tout l'espace, sans la démo.
//
// CE QUE CE BANC NE JUGE PAS : la réponse réelle de `persisted()` sur l'iPad et le Mac de Grégoire (c'est
// la mesure que la ligne sert à prendre) ; `persisted()` est doublé ici. Les évaluations sont écrites
// en base avec leurs dates, pas saisies par l'écran « Évaluer ».

const heuresApres = (h) => new Date(HORLOGE.getTime() + h * 3600 * 1000).toISOString();

test.describe('Q8 · la ligne « Stockage protégé » de l\'encadré « Espace de stockage »', () => {
    async function lireLEncadre(page, etat) {
        await page.evaluate((etat) => {
            window.__persistDemande = 0;
            const faux = { estimate: async () => ({ usage: 1024 * 1024, quota: 1024 * 1024 * 1024 }) };
            if (etat !== 'absent') faux.persisted = async () => etat === 'oui';
            faux.persist = async () => { window.__persistDemande += 1; return true; };
            Object.defineProperty(navigator, 'storage', { configurable: true, value: faux });
            const q = document.getElementById('travaux-quota-info');
            if (q) q.textContent = '';
        }, etat);
        await page.evaluate(() => window.naviguerVers('evaluations', 'exporter'));
        await page.waitForFunction(() => /Rangement :/.test((document.getElementById('travaux-quota-info') || {}).textContent || ''));
        return page.evaluate(() => ({
            lignes: Array.from(document.querySelectorAll('#travaux-quota-info p')).map((p) => p.textContent.trim()),
            persistDemande: window.__persistDemande
        }));
    }

    test('protégé : « oui » ; non protégé : « non », avec sa raison ; API absente : pas de ligne ; persist() n\'est jamais demandé', async ({ page }) => {
        test.setTimeout(120000);
        page.setDefaultTimeout(20000);
        await ouvrirEspaceVide(page);
        await peuplerUnTrimestreReel(page);

        const oui = await lireLEncadre(page, 'oui');
        expect(oui.lignes[oui.lignes.length - 1]).toBe('Stockage protégé : oui');
        expect(oui.lignes[oui.lignes.length - 2], 'sous « Rangement »').toMatch(/^Rangement : /);
        // À la première visite, le démarrage du rangement des copies demande `persist()` une fois (js/travaux-stockage.js,
        // d'avant ce lot) : le compte se juge donc aux visites suivantes, où seul l'encadré lit l'état.
        expect(oui.persistDemande, 'témoin : la demande du démarrage, pas plus').toBeLessThanOrEqual(1);

        await page.evaluate(() => window.naviguerVers('evaluations', 'liste'));
        const non = await lireLEncadre(page, 'non');
        expect(non.lignes[non.lignes.length - 1]).toBe('Stockage protégé : non, le navigateur peut effacer ces données s\'il manque de place.');
        expect(non.persistDemande, 'lire n\'est pas demander').toBe(0);

        await page.evaluate(() => window.naviguerVers('evaluations', 'liste'));
        const absent = await lireLEncadre(page, 'absent');
        expect(absent.lignes.some((l) => /Stockage protégé/.test(l)), 'aucune ligne').toBe(false);
        expect(absent.lignes[absent.lignes.length - 1]).toMatch(/^Rangement : /);
    });
});

test.describe('Q9 · « N productions évaluées depuis ton dernier codex »', () => {
    const mention = (page) => page.locator('#codex-menu-statut-haut [data-codex-copies-depuis]');

    async function ouvrirLeMenu(page) {
        await page.evaluate(() => {
            if (!document.getElementById('codex-menu').classList.contains('u-hide')) Codex.toggleMenu();
            Codex.toggleMenu();
        });
        await expect(page.locator('#codex-menu')).toBeVisible();
    }

    /** Écrit les évaluations d'un trimestre telles quelles, et dit au codex que l'espace a changé. */
    async function poser(page, cle, evaluations) {
        await page.evaluate(({ cle, evaluations }) => {
            db.setSync(cle, evaluations);
            Codex.marquerModification();
        }, { cle, evaluations });
    }

    const lot = (prefixe, n, date, champ = 'dateEvaluation') =>
        Array.from({ length: n }, (_, i) => ({ id: prefixe + i, etudiantDA: 'DA' + i, productionId: 'P1', [champ]: date }));

    async function mettreAJourLeCodex(page) {
        await page.evaluate(() => { Codex.actionEnregistrer(); });
        await page.waitForFunction(() => { const e = Codex.etat(); return e.actif && !e.modificationsNonSauvees; }, null, { timeout: 60000 });
    }

    test('sans codex : rien ; 1, puis 12 sur deux trimestres ; la démo et l\'avant ne comptent pas ; vue simple ; la mise à jour l\'efface', async ({ page }) => {
        test.setTimeout(240000);
        page.setDefaultTimeout(20000);
        await ouvrirEspaceVide(page);
        await peuplerUnTrimestreReel(page);
        await page.evaluate(() => {
            window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
            window.showSaveFilePicker = async () => ({
                async createWritable() { return { async write() {}, async close() {}, async abort() {} }; }
            });
        });

        // ----- Aucun codex actif : des évaluations récentes, aucune mention.
        await poser(page, 'a2026_evaluationsSauvegardees', lot('E', 3, heuresApres(1)));
        expect(await page.evaluate(() => Codex.etat().actif), 'témoin : pas de codex').toBe(false);
        await ouvrirLeMenu(page);
        await expect(mention(page)).toHaveCount(0);

        // ----- Le codex est écrit : il porte ces trois évaluations. À jour : aucune mention.
        await page.clock.setFixedTime(new Date(HORLOGE.getTime() + 2 * 3600 * 1000));
        await mettreAJourLeCodex(page);
        await ouvrirLeMenu(page);
        await expect(page.locator('#codex-menu-statut-haut')).toContainText('Ton codex est à jour');
        await expect(mention(page)).toHaveCount(0);

        // ----- Un changement qui n'est pas une évaluation : la phrase, sans mention (compte 0).
        await page.evaluate(() => Codex.marquerModification());
        await ouvrirLeMenu(page);
        await expect(page.locator('#codex-menu-statut-haut')).toContainText('Ton codex n\'a pas tes derniers changements');
        await expect(mention(page)).toHaveCount(0);

        // ----- Une évaluation créée après le codex ; celles d'avant et celles de la démo ne comptent pas.
        await poser(page, 'a2026_evaluationsSauvegardees', lot('E', 3, heuresApres(1)).concat(lot('N', 1, heuresApres(3))));
        await poser(page, 'demo_evaluationsSauvegardees', lot('D', 4, heuresApres(3)));
        await ouvrirLeMenu(page);
        await expect(mention(page)).toHaveText('1 production évaluée depuis ton dernier codex');
        // Sous la phrase d'état, dans le même bandeau.
        expect(await page.evaluate(() => {
            const etat = document.querySelector('#codex-menu-statut-haut .codex-statut-etat');
            return etat.nextElementSibling && etat.nextElementSibling.hasAttribute('data-codex-copies-depuis');
        }), 'juste sous « Ton codex n\'a pas tes derniers changements »').toBe(true);

        // ----- 12 : sept dans un trimestre (dont trois d'avant, modifiées depuis), cinq dans un autre.
        await poser(page, 'a2026_evaluationsSauvegardees',
            lot('E', 3, heuresApres(1)).map((e) => ({ ...e, dateModification: heuresApres(4) })).concat(lot('N', 4, heuresApres(3))));
        await poser(page, 'h2027_evaluationsSauvegardees', lot('H', 5, heuresApres(3)).concat(lot('V', 2, heuresApres(1))));
        await ouvrirLeMenu(page);
        await expect(mention(page)).toHaveText('12 productions évaluées depuis ton dernier codex');

        // ----- Vue simple : la mention, sous « Ton fichier n'a pas tes derniers changements. »
        await page.evaluate(() => Codex.toggleMenu());
        await page.locator('#entete-menu-bouton').click();
        await page.locator('#menu-vue-simple').click();
        await expect(page.locator('body')).toHaveClass(/vue-simple/);
        await ouvrirLeMenu(page);
        await expect(page.locator('#codex-menu-statut-haut .vs-phrase-sauvegarder')).toBeVisible();
        // S12 (Grégoire, 21 déc.) : en vue simple, le mot de la phrase d'état, « fichier ».
        await expect(mention(page)).toHaveText('12 productions évaluées depuis ton dernier fichier');
        await page.evaluate(() => Codex.toggleMenu());
        await page.locator('#entete-menu-bouton').click();
        await page.locator('#menu-vue-etendue').click();
        await expect(page.locator('body')).not.toHaveClass(/vue-simple/);

        // ----- La mise à jour du codex : la mention disparaît, et ne revient pas au prochain changement sans évaluation.
        await page.clock.setFixedTime(new Date(HORLOGE.getTime() + 6 * 3600 * 1000));
        await mettreAJourLeCodex(page);
        await ouvrirLeMenu(page);
        await expect(mention(page)).toHaveCount(0);
        await page.evaluate(() => Codex.marquerModification());
        await ouvrirLeMenu(page);
        await expect(page.locator('#codex-menu-statut-haut')).toContainText('Ton codex n\'a pas tes derniers changements');
        await expect(mention(page)).toHaveCount(0);
    });
});
