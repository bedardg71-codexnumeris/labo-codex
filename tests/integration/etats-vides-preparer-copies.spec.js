import { test, expect } from '@playwright/test';
import { ouvrirEspaceVide, mettreLaClasseEnPlace } from './harness/classe-de-banc.js';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// « AUCUN TRAVAIL IMPORTÉ » SUR PRÉPARER (10 nov. 2026)
// =======================================================================
//
// Rapport iPad de Grégoire (BUG_grégoire_2026-11-10_15-20-18, 1.241.0) : sur
// Évaluation › Préparer, le bandeau « Aucun travail importé » paraissait alors que
// le groupe avait des copies. etats-vides.js jugeait la page par son DOM, et
// Préparer ne montre jamais les copies importées ; le bandeau posé avant un import
// restait aussi après lui. Correctif : PR n° 15 (lot/bandeau-preparer, a0d6808).
// Le banc Vitest (etats-vides-preparer-copies-importees.test.js) tient la logique ;
// celui-ci, la page réelle sous WebKit.
//
// Pourquoi pas la démonstration : les états vides s'y taisent tous
// (`estDonneesDemoActives`) et elle n'a aucune copie. Le banc part d'une classe mise en
// place par le deuxième parcours (classe-de-banc.js), plus une production posée.
//
// Ce qui n'est pas le vrai : sous WebKit, les blobs des copies vivent dans le
// sessionStorage (WebKit refuse un Blob en IndexedDB sous file://, cf. le banc du
// parcours 4, d'où vient ce magasin) ; la production est posée en base, sans grille.
// Noms manifestement fictifs (règle 6).

const BANDEAU = '#evaluations-importer .etat-vide-banniere';

// Le magasin du banc du parcours 4 (parcours-4-recevoir-et-rendre-2026-11-09.spec.js), à l'identique.
async function magasinDeCopiesDuBanc(page) {
    if (page.context().browser().browserType().name() !== 'webkit') return;
    await page.addInitScript(() => {
        const CLE = '__banc_copies';
        const lire = () => { try { return JSON.parse(sessionStorage.getItem(CLE) || '{}'); } catch (e) { return {}; } };
        const ecrire = (o) => sessionStorage.setItem(CLE, JSON.stringify(o));
        const brancher = (db) => {
            db.storeBlob = async (enr) => {
                const u = new Uint8Array(await enr.blob.arrayBuffer());
                let bin = ''; for (let i = 0; i < u.length; i++) bin += String.fromCharCode(u[i]);
                const o = lire(); o[enr.id] = Object.assign({}, enr, { blob: null, b64: btoa(bin), type: enr.blob.type }); ecrire(o);
            };
            db.getBlob = async (id) => {
                const r = lire()[id]; if (!r) return null;
                const bin = atob(r.b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
                const enr = Object.assign({}, r, { blob: new Blob([u], { type: r.type }) }); delete enr.b64; delete enr.type; return enr;
            };
            db.deleteBlob = async (id) => { const o = lire(); delete o[id]; ecrire(o); };
            db.listBlobIds = async () => Object.keys(lire());
        };
        let interne;
        Object.defineProperty(window, 'db', { configurable: true, get: () => interne, set: (v) => { interne = v; if (v) brancher(v); } });
    });
}

async function fermerLeRappel(page) {
    await page.evaluate(() => {
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
        const o = document.querySelector('#overlay-backup-reminder.actif');
        const b = o && [...o.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Plus tard');
        if (b) b.click();
    });
}

/**
 * Ouvre Évaluation › Préparer, puis fait juger la page par etats-vides.js tout de suite : le
 * même jugement que l'injection différée (350 ms après l'affichage), sans pause fixe
 * (sentinelle-pauses-apres-ouverture). L'injection différée, quand elle vient, rend le même verdict.
 */
async function ouvrirPreparer(page) {
    await page.evaluate(() => { afficherSection('evaluations'); afficherSousSection('evaluations-importer'); });
    await page.waitForFunction(() => !!document.getElementById('travaux-drop-zone'));
    await page.evaluate(() => window.etatsVides.afficherPourSousSection('evaluations-importer'));
}

const nbCopies = (page) => page.evaluate(() => (travauxStockage.obtenirFichiersGroupeActif() || []).length);

test('Préparer : sans copie, le bandeau paraît et part au premier import ; avec des copies, il ne revient pas (WebKit)', async ({ page }) => {
    test.setTimeout(240000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await magasinDeCopiesDuBanc(page);
    await ouvrirEspaceVide(page, 1180);
    await mettreLaClasseEnPlace(page);
    await page.evaluate(() => {
        const gc = db.getSync('groupeCoursActif', null);
        db.setSync(cle('productions'), [{ id: 'PROD_banc_bandeau', titre: 'Journal fictif', type: 'travail', ponderation: 100, coursId: gc && gc.coursId, dansBibliotheque: true }]); // security-ok: fixture de test
    });
    await fermerLeRappel(page);

    // 1. Un groupe sans copie : le bandeau paraît (contre-épreuve : le correctif ne l'a pas muet).
    expect(await nbCopies(page)).toBe(0);
    await ouvrirPreparer(page);
    await expect(page.locator(BANDEAU)).toHaveCount(1);
    await expect(page.locator(BANDEAU)).toContainText('Aucun travail import');

    // 2. Une photo déposée : la file d'import la porte, le bandeau part.
    const dt = await page.evaluateHandle(async () => {
        const c = document.createElement('canvas');
        c.width = 300; c.height = 390;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 300, 390);
        ctx.fillStyle = '#202020'; ctx.fillRect(30, 30, 150, 20);
        const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
        const d = new DataTransfer();
        d.items.add(new File([blob], 'IMG_0101.png', { type: 'image/png', lastModified: Date.UTC(2026, 10, 10, 15) }));
        return d;
    });
    await page.dispatchEvent('#travaux-drop-zone', 'drop', { dataTransfer: dt });
    await expect(page.locator('.pipeline-col-originaux .pipeline-fichier-ligne')).toHaveCount(1);
    await expect(page.locator(BANDEAU), 'une photo en file : le bandeau part').toHaveCount(0);

    // 3. La production, l'élève, puis l'import.
    await page.selectOption('.pipeline-production-selecteur select', 'PROD_banc_bandeau');
    await page.locator('.pipeline-fichier-ligne').first().click();
    // #1358 (21 déc. 2026) : une fois la vignette de la photo prête, « Préparer » se redessine en entier
    // (`_planifierRefreshUI`, 500 ms, puis `rafraichirPipelineUI`, 150 ms : environ 0,7 s après le dépôt). Ce redessin
    // vide le champ et retire la liste ; s'il tombe juste après l'affichage de la liste, la ligne de l'élève ne
    // revient jamais et l'essai expirait à 240 s (mesuré : rouge selon la vitesse de la machine). Ce banc juge le
    // bandeau, pas l'autocomplétion : la saisie est refaite si un redessin l'a effacée. Le défaut du champ, lui,
    // reste à la fiche #1358.
    const champ = page.locator('.pipeline-input-etudiant');
    await expect(async () => {
        await champ.click({ timeout: 5000 });
        await champ.fill('2390001', { timeout: 5000 });
        await page.locator('.pipeline-autocomplete-item[data-param2="2390001"]').dispatchEvent('mousedown', {}, { timeout: 2000 });
        await expect(champ).toHaveValue('Alix Alpaga', { timeout: 1000 });
    }).toPass({ timeout: 30000 });
    // Le clic qu'on éprouve : l'import réel, qui redessine Préparer (fin-de-session §4.1 bis).
    await page.click('[data-action="travauxUI.appliquerEtImporter"]');
    await expect(page.locator('.modal-overlay.actif')).toContainText('1 fichier(s) seront importés');
    await page.locator('.modal-overlay.actif button', { hasText: 'Oui, importer' }).click();
    await page.waitForFunction(() => travauxImport.obtenirFileDAttente().length === 0 && !travauxImport.importEnCours, null, { timeout: 60000 });
    await expect.poll(() => nbCopies(page), { message: 'la copie est enregistrée' }).toBe(1);

    // 4. Retour sur Préparer (l'import mène à la liste) : la file est vide, le groupe a une copie, aucun bandeau.
    await ouvrirPreparer(page);
    await expect(page.locator('.pipeline-col-originaux .pipeline-fichier-ligne')).toHaveCount(0);
    await expect(page.locator(BANDEAU), 'un groupe qui a une copie : aucun bandeau sur Préparer').toHaveCount(0);

    // 5. Rechargé, comme une session qui rouvre le lendemain : toujours aucun bandeau.
    await page.reload();
    await attendreApplication(page);
    await fermerLeRappel(page);
    expect(await nbCopies(page)).toBe(1);
    await ouvrirPreparer(page);
    await expect(page.locator(BANDEAU), 'rechargé : aucun bandeau').toHaveCount(0);

    expect(erreurs, erreurs.join(' | ')).toEqual([]);
});

// #1358, le défaut du champ (22 déc. 2026) : « Préparer » se redessine en entier ~0,7 s après un dépôt (vignette prête).
// Qui tapait déjà dans « Étudiant·e » perdait sa saisie, le curseur et la liste. Le redessin relève maintenant la saisie
// en cours et la repose (`_releverSaisiesEtudiant`, `_reposerSaisiesEtudiant`, js/travaux-ui.js). Le banc force le
// redessin par le même appel que la vignette (`rafraichirPipelineUI`) : il ne dépend pas de la vitesse de la machine.
// BREAK-TEST (22 déc.) : sur l'arbre d'avant le correctif, « la saisie reste » est ROUGE (le champ est vide).
test('Préparer : un redessin ne vide pas le champ Étudiant·e en cours de saisie, et un choix fait l’emporte', async ({ page }) => {
    test.setTimeout(240000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await magasinDeCopiesDuBanc(page);
    await ouvrirEspaceVide(page, 1180);
    await mettreLaClasseEnPlace(page);
    await fermerLeRappel(page);
    await ouvrirPreparer(page);

    const dt = await page.evaluateHandle(async () => {
        const c = document.createElement('canvas');
        c.width = 300; c.height = 390;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 300, 390);
        const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
        const d = new DataTransfer();
        d.items.add(new File([blob], 'IMG_0102.png', { type: 'image/png', lastModified: Date.UTC(2026, 11, 22, 15) }));
        return d;
    });
    await page.dispatchEvent('#travaux-drop-zone', 'drop', { dataTransfer: dt });
    await expect(page.locator('.pipeline-col-originaux .pipeline-fichier-ligne')).toHaveCount(1);
    await page.locator('.pipeline-fichier-ligne').first().click();

    // Le redessin de la vignette (dépôt + ~0,7 s) est passé quand la vignette est là : on part d'une page au repos.
    const champ = page.locator('.pipeline-input-etudiant');
    await expect(champ).toHaveCount(1);
    await page.evaluate(() => new Promise((fin) => setTimeout(fin, 1200)));   // security-ok: laisser passer le redessin propre au dépôt, qu'on ne juge pas ici

    const redessiner = () => page.evaluate(() => new Promise((fin) => {
        document.querySelector('.pipeline-input-etudiant').setAttribute('data-banc-ancien', '1');
        window.travauxUI.rafraichirPipelineUI();
        setTimeout(fin, 400);   // l'anti-rebond du redessin est de 150 ms
    }));

    // 1. Une saisie en cours, liste ouverte : le redessin la garde, avec le curseur et la liste.
    await champ.click();
    await champ.pressSequentially('2390001');
    await expect(page.locator('.pipeline-autocomplete-item[data-param2="2390001"]')).toBeVisible();
    await page.evaluate(() => document.querySelector('.pipeline-input-etudiant').setSelectionRange(3, 3));
    await redessiner();
    expect(await champ.getAttribute('data-banc-ancien'), 'le champ a bien été redessiné').toBeNull();
    await expect(champ, 'la saisie reste').toHaveValue('2390001');
    expect(await page.evaluate(() => {
        const c = document.querySelector('.pipeline-input-etudiant');
        return { actif: document.activeElement === c, debut: c.selectionStart, fin: c.selectionEnd };
    }), 'le curseur reste où il était').toEqual({ actif: true, debut: 3, fin: 3 });
    await expect(page.locator('.pipeline-autocomplete-item[data-param2="2390001"]'), 'la liste revient').toBeVisible();

    // 2. L'élève choisi : la saisie tapée ne revient pas par-dessus au redessin suivant.
    await page.locator('.pipeline-autocomplete-item[data-param2="2390001"]').dispatchEvent('mousedown');
    await expect(champ).toHaveValue('Alix Alpaga');
    await redessiner();
    await expect(champ, 'le choix tient, la saisie « 2390001 » ne revient pas').not.toHaveValue('2390001');
    expect(await page.evaluate(() => travauxImport.obtenirFileDAttente()[0].etudiantDA)).toBe('2390001');

    expect(erreurs, erreurs.join(' | ')).toEqual([]);
});

// #1429 (31 déc. 2026) : choisir la production redessine tout « Préparer » 0,2 à 0,8 s plus tard, bouton « Importer »
// compris. Un appui commencé avant ce redessin et levé après ne rendait aucun clic : la fenêtre de confirmation ne
// venait pas. Le redessin attend maintenant la fin de l'appui (`_appuiDansPreparer`, js/travaux-ui.js).
// L'essai appuie aussitôt la production choisie et lève 900 ms plus tard : le redessin tombe toujours dans l'appui.
// BREAK-TEST (31 déc.) : sur l'arbre d'avant le correctif, « la fenêtre de confirmation vient » est ROUGE.
test('Préparer : « Importer » touché aussitôt la production choisie, le clic compte', async ({ page }) => {
    test.setTimeout(240000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await magasinDeCopiesDuBanc(page);
    await ouvrirEspaceVide(page, 1180);
    await mettreLaClasseEnPlace(page);
    await page.evaluate(() => {
        const gc = db.getSync('groupeCoursActif', null);
        db.setSync(cle('productions'), [{ id: 'PROD_banc_1429', titre: 'Journal fictif', type: 'travail', ponderation: 100, coursId: gc && gc.coursId, dansBibliotheque: true }]); // security-ok: fixture de test
    });
    await fermerLeRappel(page);
    await ouvrirPreparer(page);

    const dt = await page.evaluateHandle(async () => {
        const c = document.createElement('canvas');
        c.width = 300; c.height = 390;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 300, 390);
        const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
        const d = new DataTransfer();
        d.items.add(new File([blob], 'IMG_0103.png', { type: 'image/png', lastModified: Date.UTC(2026, 11, 31, 15) }));
        return d;
    });
    await page.dispatchEvent('#travaux-drop-zone', 'drop', { dataTransfer: dt });
    await expect(page.locator('.pipeline-col-originaux .pipeline-fichier-ligne')).toHaveCount(1);

    // Le redessin propre au dépôt (vignette prête) est passé quand « Préparer » ne change plus depuis 1 s.
    await page.evaluate(() => new Promise((fin) => {
        const zone = document.getElementById('evaluations-contenu-import');
        let t = setTimeout(pose, 1000);
        const o = new MutationObserver(() => { clearTimeout(t); t = setTimeout(pose, 1000); });
        function pose() { o.disconnect(); fin(); }
        o.observe(zone, { childList: true, subtree: true });
    }));

    const IMPORTER = '[data-action="travauxUI.appliquerEtImporter"]';
    await page.locator(IMPORTER).scrollIntoViewIfNeeded();
    const b = await page.locator(IMPORTER).boundingBox();
    await page.evaluate((s) => document.querySelector(s).setAttribute('data-banc-ancien', '1'), IMPORTER);
    await page.selectOption('.pipeline-production-selecteur select', 'PROD_banc_1429');
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { delay: 900 });

    await expect(page.locator('.modal-overlay.actif'), 'la fenêtre de confirmation vient').toContainText('Journal fictif');
    // Le redessin remis à plus tard a bien lieu, une fois l'appui levé : le bouton est neuf.
    await expect.poll(() => page.evaluate((s) => document.querySelector(s).getAttribute('data-banc-ancien'), IMPORTER), { message: 'le redessin remis a lieu après le lever' }).toBeNull();
    expect(erreurs, erreurs.join(' | ')).toEqual([]);
});
