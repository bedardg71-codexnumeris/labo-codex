import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// « CLORE DÉFINITIVEMENT » (24 déc. 2026) — LE GESTE, DANS LE NAVIGATEUR
// =======================================================================
//
// La logique est jugée par tests/unit/clore-definitivement-2026-12-24.test.js, avec un double de
// `supprimerTrimestre`. Ce banc juge le geste sur la vraie page, la vraie base et le VRAI
// `supprimerTrimestre` : après « Clore définitivement », plus un nom du trimestre ne reste dans le
// stockage du navigateur (IndexedDB, localStorage, cache mémoire). Tous les noms sont inventés.

const CLOS = 'a2031';
const ACTIF = 'h2032';
const FICHIER = 'codex-data-anonyme-a2031-2031-12-20.json';
const NOMS = ['Latulipe', 'Tremblay', '2031001', '2031002', 'Marc-Antoine'];

async function ouvrir(page, options) {
    options = options || {};
    page.setDefaultTimeout(15000);
    await page.setViewportSize({ width: 820, height: 1180 });   // iPad en portrait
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
    await page.evaluate(async ({ CLOS, ACTIF, FICHIER, sansFichier, actifClos }) => {
        const clos = { id: CLOS, nom: 'Automne 2031', archive: true, dateFin: '2031-12-20' };
        if (!sansFichier) clos.codexDataAnonyme = { nom: FICHIER, date: '2031-12-20' };
        // Clos par la fenêtre d'aujourd'hui : les notes livrées sont inscrites. `sansFichier` : un trimestre clos AVANT, sans elles.
        if (!sansFichier) await db.set(CLOS + '_notesLivrees', { '2031001': { note: 71, retenue: false }, '2031002': { note: null, retenue: false } });
        await db.set(CLOS + '_indicesCP', { '2031001': { actuel: { C: 80, P: 71 } } });
        await db.set('trimestres', [Object.assign({ id: ACTIF, nom: 'Hiver 2032', actif: true }, actifClos ? { archive: true, dateFin: '2032-05-20' } : {}), clos]);
        await db.set('trimestreActif', ACTIF);
        await db.set('cours', [{ id: 'C1', codeCours: '601-101-MQ', nomCours: 'Écriture et littérature' }]);
        await db.set(CLOS + '_groupesCours', [{ id: 'GC_A1', coursId: 'C1', groupeNum: '00001', nom: 'A2031-601-101-MQ-00001' }]);
        await db.set(CLOS + '_groupeEtudiants', [
            { id: 1, da: '2031001', prenom: 'Rose', nom: 'Latulipe', groupe: '00001', sa: '', caf: '' },
            { id: 2, da: '2031002', prenom: 'Éloïse', nom: 'Tremblay', groupe: '00001', sa: '', caf: '' }
        ]);
        await db.set(CLOS + '_evaluationsSauvegardees', [
            { id: 'EV1', etudiantDA: '2031001', etudiantNom: 'Rose Latulipe', productionId: 'P1', noteFinale: 71, criteres: [], retroactionFinale: 'Bien, Marc-Antoine aussi.' }
        ]);
        await db.set(CLOS + '_presences', [{ date: '2031-09-03', da: '2031002', statut: 'present' }]);
        await db.set(ACTIF + '_groupeEtudiants', [{ id: 11, da: '2032011', prenom: 'Florence', nom: 'Gauthier', groupe: '00001', sa: '', caf: '' }]);
    }, { CLOS, ACTIF, FICHIER, sansFichier: !!options.sansFichier, actifClos: !!options.actifClos });
    if (options.actifClos) {
        // Le trimestre ACTIF est clos lui aussi : la page se recharge pour que la garde du mode archive soit posée.
        await page.evaluate(async () => { if (db.flush) await db.flush(); });
        await page.reload();
        await page.waitForLoadState('domcontentloaded');
        await attendreApplication(page);
    }
}

/** Tout ce que le navigateur garde, en un seul texte : IndexedDB, localStorage et cache mémoire. */
const toutLeStockage = (page) => page.evaluate(async () => {
    const morceaux = [];
    for (const k of await db.keys()) morceaux.push(k + '=' + JSON.stringify(await db.get(k, null)));
    for (const k of Object.keys(localStorage)) morceaux.push(k + '=' + localStorage.getItem(k));
    if (db.memoryCache) db.memoryCache.forEach((v, k) => morceaux.push(k + '=' + JSON.stringify(v)));
    return morceaux.join('\n');
});

async function ouvrirLaFenetre(page) {
    await page.evaluate(() => ouvrirBibliothequeTrimestreV2());
    const biblio = page.locator('#modalBibliothequeTrimestres');
    await expect(biblio).toBeVisible();
    // Un trimestre clos n'offre plus « Supprimer… » (qui écrirait un codex à part, nominatif) : il offre ce geste.
    await expect(biblio.locator('[data-action="confirmerSuppressionTrimestre"][data-param="' + CLOS + '"]')).toHaveCount(0);
    await biblio.locator('[data-action="confirmerClotureDefinitive"][data-param="' + CLOS + '"]').dispatchEvent('click');
    const fenetre = page.locator('#overlay-cloture-trimestre');
    await expect(fenetre).toBeVisible();
    return fenetre;
}

test.describe('Clore définitivement un trimestre clos', () => {
    test('⭐ le fichier fait à « Clore » est rappelé ; le nom retapé allume le bouton ; après le geste, plus un nom dans le stockage', async ({ page }) => {
        await ouvrir(page);
        expect(await toutLeStockage(page)).toContain('Latulipe');   // le témoin : les noms y sont AVANT
        const fenetre = await ouvrirLaFenetre(page);
        const clore = fenetre.locator('[data-cloture="clore"]');

        await expect(fenetre.locator('#cloture-titre')).toHaveText('Clore définitivement le trimestre « Automne 2031 »');
        await expect(fenetre.locator('.cloture-etat')).toHaveText('Fichier anonymisé enregistré à la clôture, le 20 décembre 2031 : ' + FICHIER);
        await expect(fenetre.locator('[data-cloture="revenir"]')).toHaveText('Préparer un nouveau fichier');
        // Lot 3 du portrait : la fenêtre s'ouvre sur sa première chose à lire, ici le rappel d'appréciation (ce groupe
        // fictif n'en a pas), et non plus sur le nom à retaper, qui est tout en bas.
        await expect(fenetre.locator('[data-cloture="ajouter-appreciation"]')).toBeFocused();

        // Correction à S9 (25 déc. 2026) : la liste inscrite à « Clore » se revoit tant que le trimestre n'est pas détruit.
        await expect(fenetre.locator('[data-cloture-note="notes-confirmees"]')).toHaveText('Notes confirmées : 2 élèves, dont 0 note fixée par toi et 1 sans note.');
        await fenetre.locator('[data-cloture="revoir-notes"]').click();
        await expect(fenetre.locator('input[data-cloture-note-da="2031001"]')).toHaveValue('71');   // ce qui est inscrit
        // Revue sans changement : le fichier fait à « Clore » reste valable.
        await fenetre.locator('[data-cloture="confirmer-notes"]').click();
        await expect(fenetre.locator('.cloture-etat')).toHaveText('Fichier anonymisé enregistré à la clôture, le 20 décembre 2031 : ' + FICHIER);

        await expect(fenetre.locator('#cloture-pseudonyme')).toBeHidden();
        // Le fichier rappelé porte les deux renseignements : la note « ne les porte pas » ne vaut que pour un fichier NEUF.
        await expect(fenetre.locator('[data-cloture-note="sans-mesures"]')).toBeHidden();
        // Lot 3 du portrait : après les notes, l'étape qui suit est le portrait, pas le nom à retaper tout en bas.
        await expect(fenetre.locator('[data-etape="portrait"] [data-portrait="produire"]').first()).toBeFocused();
        await expect(clore).toHaveText('Clore définitivement');
        await expect(clore).toBeDisabled();
        await page.screenshot({ path: test.info().outputPath('clore-definitivement.png'), fullPage: false });

        await fenetre.locator('#cloture-nom-retape').fill('Automne 2032');
        await expect(clore).toBeDisabled();
        await fenetre.locator('#cloture-nom-retape').fill('Automne 2031');
        await expect(clore).toBeEnabled();
        await clore.click();
        await expect(fenetre).toHaveCount(0);

        const reste = await toutLeStockage(page);
        NOMS.forEach((n) => expect(reste, n).not.toContain(n));
        expect(reste).not.toContain(CLOS + '_');
        expect(reste).toContain('Gauthier');   // l'actif est intact
        const etat = await page.evaluate(() => ({
            trimestres: db.getSync('trimestres', []).map((t) => t.id),
            traces: db.getSync('trimestresClosDefinitivement', [])
        }));
        expect(etat.trimestres).toEqual([ACTIF]);
        expect(etat.traces).toHaveLength(1);
        expect(etat.traces[0]).toMatchObject({ id: CLOS, nom: 'Automne 2031', eleves: 2, fichier: FICHIER });
        // La bibliothèque redessinée dit la trace.
        await expect(page.locator('#modalBibliothequeTrimestres')).toContainText('Trimestre clos définitivement : Automne 2031.');
    });

    // Suivi longitudinal, lot C (26 déc. 2026) : la fenêtre NOMME les élèves de ce trimestre inscrits au suivi d'un trimestre
    // à l'autre, et le mot de la fin ne dit plus « aucun nom » : la copie de leur dossier reste, sous leur nom, au registre.
    test('⭐ un élève suivi d\'un trimestre à l\'autre est nommé avant la destruction, et le mot de la fin le compte', async ({ page }) => {
        await ouvrir(page);
        await page.evaluate(async ({ CLOS }) => {
            await db.set('registreLongitudinal', {
                format: 'registre-longitudinal', version: 1, modeles: { grilles: {}, echelles: {} }, regles: {},
                eleves: { 2031001: { da: '2031001', prenom: 'Rose', nom: 'Latulipe', inscritLe: '2031-12-21', dossiers: [{ trimestre: CLOS, coursId: 'C1', coursCode: '601-101-MQ' }], resultatsUlterieurs: [] } }
            });
        }, { CLOS });
        const fenetre = await ouvrirLaFenetre(page);
        const phrase = fenetre.locator('[data-cloture-note="suivis-nominatifs"]');
        await expect(phrase).toHaveText('1 élève de ce trimestre est inscrit au suivi d\'un trimestre à l\'autre : Rose Latulipe. La copie de son dossier reste dans Luciole, sous son nom, jusqu\'à la fermeture de son suivi.');
        await phrase.scrollIntoViewIfNeeded();
        await page.screenshot({ path: 'test-results/cloture-definitive-suivis-nommes.png', fullPage: false });
        await fenetre.locator('#cloture-nom-retape').fill('Automne 2031');
        await fenetre.locator('[data-cloture="clore"]').click();
        await expect(fenetre).toHaveCount(0);
        await expect(page.locator('body')).toContainText('Il reste dans Luciole, sous son nom, la copie du dossier de 1 élève inscrit au suivi d\'un trimestre à l\'autre.');
        // Le registre n'a pas bougé : c'est l'exception bornée.
        expect(await page.evaluate(() => Object.keys(db.getSync('registreLongitudinal', {}).eleves))).toEqual(['2031001']);
    });

    // 25 déc. 2026 — MESURÉ : quand le trimestre ACTIF est clos (entre deux trimestres), la garde du mode archive
    // (index.html) gelait le nom à retaper et le bouton rouge de cette fenêtre : le geste ne se menait pas au bout au
    // toucher. Ce banc passe par de VRAIS touchers (`click()` de Playwright vérifie que l'élément reçoit le pointeur ;
    // `dispatchEvent` et `fill` ne le vérifient pas, et c'est ainsi que le défaut avait passé).
    test('⭐ trimestre actif clos : le geste se mène au bout au toucher, du rappel de l\'accueil au bouton rouge', async ({ page }) => {
        await ouvrir(page, { actifClos: true });
        expect(await page.evaluate(() => document.body.classList.contains('mode-archive'))).toBe(true);
        await page.locator('.accueil-rappel-cloture [data-action="confirmerClotureDefinitive"]').click();
        const fenetre = page.locator('#overlay-cloture-trimestre');
        await expect(fenetre).toBeVisible();
        // Rien de ce qui se touche dans la fenêtre n'est gelé.
        expect(await fenetre.evaluate((el) => Array.from(el.querySelectorAll('input, select, textarea, button'))
            .filter((x) => x.offsetParent !== null && getComputedStyle(x).pointerEvents === 'none').map((x) => x.id || x.getAttribute('data-cloture') || x.className))).toEqual([]);
        const clore = fenetre.locator('[data-cloture="clore"]');
        await fenetre.locator('#cloture-nom-retape').click();
        await page.keyboard.type('Automne 2031');
        await expect(clore).toBeEnabled();
        await clore.click();
        await expect(fenetre).toHaveCount(0);
        const reste = await toutLeStockage(page);
        NOMS.forEach((n) => expect(reste, n).not.toContain(n));
        expect(await page.evaluate(() => db.getSync('trimestres', []).map((t) => t.id))).toEqual([ACTIF]);

        // Les fenêtres de l'application : le champ, les choix et le bouton rouge reçoivent le toucher aussi.
        const choisi = page.evaluate(() => window.uiDialogues.demanderChoix({ titre: 'Essai', message: 'Essai', choix: [{ valeur: 'a', libelle: 'A' }, { valeur: 'b', libelle: 'B' }] }));
        await page.locator('#ui-dialogue-choix-1').click();
        await page.locator('#overlay-ui-dialogue .modal-actions .btn-principal').click();
        expect(await choisi).toBe('b');
        const saisi = page.evaluate(() => window.uiDialogues.demanderSaisie({ titre: 'Essai', message: 'Essai', variante: 'danger', texteConfirmer: 'Confirmer' }));
        await page.locator('#ui-dialogue-saisie').click();
        await page.keyboard.type('mot');
        await page.locator('#overlay-ui-dialogue .modal-actions .btn-supprimer').click();
        expect(await saisi).toBe('mot');
        // Hors de ces fenêtres, la garde tient : un champ ordinaire de la page reste gelé.
        expect(await page.evaluate(() => {
            const champ = document.createElement('input'); champ.type = 'text'; document.body.appendChild(champ);
            const gele = getComputedStyle(champ).pointerEvents; champ.remove(); return gele;
        })).toBe('none');
    });

    test('⭐ correction à S9 : une liste revue ET corrigée est réécrite, et le fichier fait à « Clore » est à refaire', async ({ page }) => {
        await ouvrir(page);
        const fenetre = await ouvrirLaFenetre(page);
        // Revue avec une correction : la liste est réécrite, et le fichier, qui porte les notes, est à refaire.
        await fenetre.locator('[data-cloture="revoir-notes"]').click();
        await fenetre.locator('input[data-cloture-note-da="2031001"]').fill('75');
        await fenetre.locator('[data-cloture="confirmer-notes"]').click();
        expect(await page.evaluate((CLOS) => db.getSync(CLOS + '_notesLivrees', null), CLOS))
            .toEqual({ '2031001': { note: 75, retenue: true }, '2031002': { note: null, retenue: false } });
        await expect(fenetre.locator('#cloture-pseudonyme')).toBeVisible();
        await expect(fenetre.locator('#cloture-nom-retape')).toBeDisabled();
    });

    test('sans fichier fait à « Clore » : il faut décider du fichier avant ; annuler ou Échap ne détruit rien', async ({ page }) => {
        await ouvrir(page, { sansFichier: true });
        const fenetre = await ouvrirLaFenetre(page);
        const clore = fenetre.locator('[data-cloture="clore"]');
        // Un trimestre clos AVANT que « Clore » inscrive les notes : la liste se fait ici, d'abord.
        await expect(fenetre.locator('[data-etape="notes"]')).toContainText('Le trimestre est clos : cette liste est gardée telle quelle, sans toucher aux notes retenues.');
        await expect(fenetre.locator('.cloture-etape-titre')).toHaveText(['1. Les notes finales', '2. Le portrait du groupe', '3. Garder un codex data anonymisé', '4. Ce qui est détruit, et ce qui ne l\'est pas']);   // lot 3 du portrait : il passe avant le fichier
        await expect(fenetre.locator('#cloture-pseudonyme')).toBeHidden();
        await expect(fenetre.locator('input[data-cloture-note-da="2031001"]')).toHaveValue('71');
        await fenetre.locator('input[data-cloture-note-da="2031001"]').fill('73');
        await fenetre.locator('[data-cloture="confirmer-notes"]').click();
        await expect(fenetre.locator('[data-cloture-note="notes-confirmees"]')).toHaveText('Notes confirmées : 2 élèves, dont 1 note fixée par toi et 1 sans note.');
        // Le trimestre est clos : la liste est rangée, la note retenue n'est pas écrite.
        expect(await page.evaluate((CLOS) => [db.getSync(CLOS + '_notesLivrees', null), db.getSync(CLOS + '_notesRetenues', null)], CLOS))
            .toEqual([{ '2031001': { note: 73, retenue: true }, '2031002': { note: null, retenue: false } }, null]);
        await expect(fenetre.locator('#cloture-pseudonyme')).toBeVisible();
        await expect(fenetre.locator('[data-cloture-note="sans-mesures"]')).toBeVisible();
        await expect(fenetre.locator('#cloture-nom-retape')).toBeDisabled();
        await expect(clore).toBeDisabled();

        await expect(fenetre.locator('[data-cloture-note="rien-ne-reste"]')).toBeHidden();
        await fenetre.locator('[data-cloture="refuser"]').click();
        // Refuser le fichier ici, c'est ne rien garder du tout : la fenêtre le dit avant le nom à retaper.
        await expect(fenetre.locator('[data-cloture-note="rien-ne-reste"]')).toContainText('il ne restera rien de ce trimestre');
        await expect(fenetre.locator('#cloture-nom-retape')).toBeEnabled();
        await fenetre.locator('#cloture-nom-retape').fill('Automne 2031');
        await expect(clore).toBeEnabled();
        await page.keyboard.press('Escape');
        await expect(fenetre).toHaveCount(0);
        expect(await toutLeStockage(page)).toContain('Latulipe');
        expect(await page.evaluate(() => db.getSync('trimestresClosDefinitivement', null))).toBe(null);
    });

    test('⭐ l\'accueil rappelle le trimestre clos et son bouton ouvre le geste ; après la clôture définitive, le rappel disparaît', async ({ page }) => {
        await ouvrir(page);
        await page.evaluate(() => window.redessinerAccueilSiVisible());
        const rappel = page.locator('.accueil-rappel-cloture');
        await expect(rappel).toHaveCount(1);
        await expect(rappel).toContainText('Le trimestre « Automne 2031 » est clos depuis le 20 décembre 2031. Il contient encore les noms des élèves.');
        await page.screenshot({ path: test.info().outputPath('rappel-accueil.png'), fullPage: false });
        await rappel.locator('button').click();
        const fenetre = page.locator('#overlay-cloture-trimestre');
        await expect(fenetre.locator('#cloture-titre')).toHaveText('Clore définitivement le trimestre « Automne 2031 »');
        await fenetre.locator('#cloture-nom-retape').fill('Automne 2031');
        await fenetre.locator('[data-cloture="clore"]').click();
        await expect(fenetre).toHaveCount(0);
        await expect(page.locator('.accueil-rappel-cloture')).toHaveCount(0);
    });
});
