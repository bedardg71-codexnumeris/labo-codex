import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import * as F from '../fixtures/portrait-fictif.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// PORTRAIT DE FIN DE TRIMESTRE, LOT 3 (24 déc. 2026) — LES TRIMESTRES DÉJÀ CLOS, DANS LE NAVIGATEUR
// =======================================================================
//
// La liste fermée des trois clés est jugée par tests/unit/portrait-trimestres-clos.test.js. Ce banc juge les
// GESTES, sur la vraie page et la vraie base (tout est fictif : tests/fixtures/portrait-fictif.js) :
//   1. Labo › Bilan d'un trimestre clos, ouvert en consultation : l'ouverture n'écrit rien ; l'appréciation,
//      l'auto-réflexion et « Ce que je retiens de ce groupe » s'écrivent ; le questionnaire reste gelé ;
//   2. « Clore définitivement » : le rappel d'appréciation, le portrait AVANT le fichier, les portraits non
//      produits dits avant la destruction ; « Ajouter une appréciation » ouvre le trimestre à Labo › Bilan ;
//      la destruction emporte les trois clés.
//
// CAPTURES=<dossier> : dépose les captures des écrans de ce lot.

const CAPTURES = process.env.CAPTURES || '';
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i, /net::ERR_FAILED/i, /Access-Control-Allow-Origin/i];

async function capturer(cible, nom) {
    if (CAPTURES) await cible.screenshot({ path: path.join(CAPTURES, nom + '.png') });
}

/** Une base vide, puis le trimestre fictif CLOS. `actif` : le trimestre ouvert à l'écran. */
async function monter(page, { actif = F.ACTIF, sans, retirer = [], plus } = {}) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder('console.error: ' + m.text()); });
    page.on('pageerror', (e) => garder('pageerror: ' + e.message));
    page.setDefaultTimeout(15000);
    await page.setViewportSize({ width: Number(process.env.LARGEUR) || 1180, height: 900 });
    await page.goto(indexHtml);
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
    await attendreApplication(page);
    const cles = Object.assign(F.clesEnBase('cumulative', sans), plus || {});
    retirer.forEach((k) => { delete cles[k]; });
    cles.trimestres = cles.trimestres.map((t) => Object.assign({}, t, { actif: t.id === actif },
        t.id === F.T ? { archive: true, dateFin: '2031-12-20' } : {}));
    cles.trimestreActif = actif;
    await page.evaluate(async (c) => { for (const k of Object.keys(c)) await db.set(k, c[k]); }, cles);
    // Rechargée : c'est le démarrage de l'application qui met un trimestre clos en lecture seule.
    await page.reload();
    await attendreApplication(page);
    await page.addStyleTag({ content: '#overlay-backup-reminder { display: none !important; }' });
    return erreurs;
}

const clesDuTrimestre = (page) => page.evaluate((T) => db.keysSync().filter((k) => k.indexOf(T + '_') === 0).sort(), F.T);
const lue = (page, nom) => page.evaluate((k) => db.getSync(k, null), F.T + '_' + nom);

async function texteDuPdf(page, chemin) {
    const octets = Array.from(fs.readFileSync(chemin));
    return page.evaluate(async (o) => {
        const doc = await pdfjsLib.getDocument({ data: new Uint8Array(o), isEvalSupported: false }).promise;
        let texte = '';
        for (let i = 1; i <= doc.numPages; i++) {
            const contenu = await (await doc.getPage(i)).getTextContent();
            texte += contenu.items.map((x) => x.str + (x.hasEOL ? '\n' : '')).join('') + '\n';
        }
        return texte;
    }, octets);
}

test.describe('Portrait, lot 3 — Labo › Bilan d\'un trimestre clos', () => {
    test('⭐ l\'ouverture n\'écrit rien ; l\'appréciation, l\'auto-réflexion et le champ du groupe s\'écrivent ; le reste reste gelé', async ({ page }) => {
        // Sans questionnaire, sans parcours ni auto-réflexion : c'est là que l'ouverture écrivait (trois clés).
        const erreurs = await monter(page, { actif: F.T, sans: { bilan: true } });
        await expect(page.locator('body')).toHaveClass(/mode-archive/);
        const avant = await clesDuTrimestre(page);
        await page.evaluate(() => { window.afficherSection('labo'); window.afficherSousSection('labo-bilan'); });
        await page.locator('#bilan-conteneur-principal .bilan-nav-btn').first().waitFor();
        expect(await clesDuTrimestre(page)).toEqual(avant);
        ['questionnaireBilan', 'parcoursBilan', 'autoreflexionBilan'].forEach((n) => expect(avant).not.toContain(F.T + '_' + n));

        // P15, en tête ; pas la phrase d'arrivée (P13), qui ne vient que de « Clore définitivement ».
        await expect(page.locator('[data-bilan="clos"]')).toHaveText('Ce trimestre est clos. Tu peux encore y ajouter l\u2019appréciation des élèves et ton bilan\u00a0; le reste ne change plus.');
        await expect(page.locator('[data-bilan="arrivee"]')).toHaveCount(0);

        // 1. L'appréciation : l'import s'offre, et « Retirer » retire (lot 1 les refusait).
        await page.evaluate(() => window.BilanReflexif.afficherVue('import'));
        const zone = page.locator('#appreciation-zone');
        await expect(zone.getByRole('button', { name: 'Importer un fichier d\u2019appréciation' })).toBeEnabled();
        expect(await zone.getByRole('button', { name: 'Importer un fichier d\u2019appréciation' }).evaluate((b) => getComputedStyle(b).pointerEvents)).not.toBe('none');
        expect(await page.locator('#appreciation-fichier').evaluate((i) => i.disabled)).toBe(false);
        await capturer(page.locator('#bilan-conteneur-principal'), 'clos-labo-bilan-appreciation');
        expect(await lue(page, 'appreciationEnseignement_gc_' + F.GC2)).not.toBeNull();
        await zone.locator('[data-action="AppreciationEnseignementEcran.retirer"][data-param="' + F.GC2 + '"]').click();
        // La porte du codex d'abord (comme toute suppression), puis la question du geste.
        await page.locator('#overlay-ui-dialogue button', { hasText: 'Retirer sans codex' }).click();
        await page.locator('#overlay-ui-dialogue').getByRole('button', { name: 'Retirer', exact: true }).click();
        await expect.poll(() => lue(page, 'appreciationEnseignement_gc_' + F.GC2)).toBeNull();
        expect(await lue(page, 'appreciationEnseignement_gc_' + F.GC1)).not.toBeNull();

        // 2. « Ce que je retiens de ce groupe » : le champ est saisissable et s'écrit à la sortie.
        await page.locator('.bilan-nav-btn', { hasText: 'Portrait du groupe' }).click();
        const champ = page.locator('#portrait-zone [data-portrait-groupe="' + F.GC2 + '"] textarea');
        expect(await champ.evaluate((c) => getComputedStyle(c).pointerEvents)).not.toBe('none');
        await champ.fill('Ajouté après la clôture.');
        await champ.blur();
        expect(await lue(page, 'portraitGroupe_gc_' + F.GC2)).toMatchObject({ retenu: 'Ajouté après la clôture.' });
        await capturer(page.locator('#bilan-conteneur-principal'), 'clos-labo-bilan-portrait');

        // 3. Le portrait se produit depuis le trimestre clos, avec les notes inscrites à « Clore ».
        const telechargement = page.waitForEvent('download');
        await page.locator('#portrait-zone [data-portrait-groupe="' + F.GC2 + '"] [data-portrait="produire"]').click();
        const fichier = await telechargement;
        const chemin = test.info().outputPath('portrait-clos.pdf');
        await fichier.saveAs(chemin);
        await page.locator('#overlay-ui-dialogue button', { hasText: 'Il y est' }).click();
        const texte = await texteDuPdf(page, chemin);
        expect(texte).toContain('Groupe 00002 \u00b7 Automne 2031 \u00b7 2 élèves');
        expect(texte).toContain('Ajouté après la clôture.');

        // 4. Le reste est gelé : le questionnaire et le parcours ne s'écrivent pas, même appelés directement.
        const refus = await page.evaluate(() => {
            const C = window.BilanReflexifCore;
            C.etat.questionnaire = C.etat.questionnaire || { blocs: [] };
            C.etat.parcours = C.etat.parcours || { etapes: [] };
            return [C.sauvegarderQuestionnaire({ discret: true }), C.sauvegarderParcours({ discret: true })];
        });
        expect(refus).toEqual([false, false]);
        const apres = await clesDuTrimestre(page);
        ['questionnaireBilan', 'parcoursBilan', 'resultatsBilan'].forEach((n) => expect(apres).not.toContain(F.T + '_' + n));
        // Et un champ hors des trois zones reste gelé par la feuille (l'éditeur du questionnaire).
        await page.evaluate(() => window.BilanReflexif.afficherVue('editeur'));
        const gele = page.locator('#bilan-vue-editeur input, #bilan-vue-editeur textarea, #bilan-vue-editeur select').first();
        if (await gele.count()) expect(await gele.evaluate((c) => getComputedStyle(c).pointerEvents)).toBe('none');
        expect(erreurs).toEqual([]);
    });

    test('l\'auto-réflexion d\'un trimestre clos s\'écrit encore', async ({ page }) => {
        const erreurs = await monter(page, { actif: F.T });
        await page.evaluate(() => { window.afficherSection('labo'); window.afficherSousSection('labo-bilan'); window.BilanReflexif.afficherVue('reflexion'); });
        const vue = page.locator('#bilan-vue-reflexion');
        const champ = vue.locator('textarea').first();
        await champ.waitFor();
        expect(await champ.evaluate((c) => getComputedStyle(c).pointerEvents)).not.toBe('none');
        const avant = JSON.stringify(await lue(page, 'autoreflexionBilan'));
        // L'auto-réflexion s'écrit à la sortie du champ.
        await champ.click();
        await champ.fill('Écrit après la clôture, de mémoire.');
        await page.keyboard.press('Tab');
        await expect.poll(async () => JSON.stringify(await lue(page, 'autoreflexionBilan'))).toContain('Écrit après la clôture, de mémoire.');
        expect(JSON.stringify(await lue(page, 'autoreflexionBilan'))).not.toBe(avant);
        expect(erreurs).toEqual([]);
    });
});

test.describe('Portrait, lot 3 — la fenêtre « Clore définitivement »', () => {
    async function ouvrirDefinitif(page) {
        await page.evaluate(() => ouvrirBibliothequeTrimestreV2());
        const biblio = page.locator('#modalBibliothequeTrimestres');
        await expect(biblio).toBeVisible();
        await biblio.locator('[data-action="confirmerClotureDefinitive"][data-param="' + F.T + '"]').dispatchEvent('click');
        const fenetre = page.locator('#overlay-cloture-trimestre');
        await expect(fenetre).toBeVisible();
        return fenetre;
    }
    const APPR_GC2 = F.T + '_appreciationEnseignement_gc_' + F.GC2;

    test('⭐ le rappel, le portrait avant le fichier, les portraits non produits ; « Ajouter une appréciation » ouvre le trimestre ; la destruction emporte tout', async ({ page }) => {
        const erreurs = await monter(page, { retirer: [APPR_GC2] });
        let fenetre = await ouvrirDefinitif(page);

        // 1. Le rappel, en tête, pour le seul groupe-cours sans appréciation. Il ne retient rien.
        const rappel = fenetre.locator('[data-etape="appreciation"]');
        await expect(rappel.locator('[data-cloture-note="sans-appreciation"]')).toHaveText('Aucune appréciation de l\'enseignement n\'est ajoutée pour : groupe 00002. Après la clôture définitive, tu ne pourras plus l\'ajouter.');
        await expect(rappel.locator('[data-cloture="ajouter-appreciation"]')).toHaveText('Ajouter une appréciation');
        expect(await fenetre.locator('.modal-cloture section.cloture-etape').first().getAttribute('data-etape')).toBe('appreciation');
        // La fenêtre s'ouvre sur le rappel : le focus y est, il n'est pas défilé hors de vue.
        await expect(rappel.locator('[data-cloture="ajouter-appreciation"]')).toBeFocused();
        await expect(rappel).toBeInViewport();
        await capturer(page, 'clore-definitivement-rappel');
        // 2-4. Les notes sont en base (inscrites à « Clore ») : le portrait d'abord, puis le fichier, puis la destruction.
        // Depuis le 25 déc. 2026 (PR 262), la liste des notes paraît toujours : déjà inscrite, elle s'affiche confirmée.
        await expect(fenetre.locator('.cloture-etape-titre')).toHaveText(['1. Les notes finales', '2. Le portrait du groupe', '3. Garder un codex data anonymisé', '4. Ce qui est détruit, et ce qui ne l\'est pas']);
        const etape = fenetre.locator('[data-etape="portrait"]');
        await expect(etape.locator('[data-portrait-groupe]')).toHaveCount(2);
        await expect(etape.locator('[data-portrait="produire"]').first()).toBeVisible();
        const nonProduits = fenetre.locator('[data-cloture-note="portraits-non-produits"]');
        await expect(nonProduits).toHaveText('Portrait non produit pour : groupe 00001, groupe 00002. Il ne pourra plus l\'être après ce geste.');
        await capturer(page, 'clore-definitivement-portrait');

        // Un portrait produit : il lit les notes EN BASE, et la phrase ne nomme plus que l'autre groupe.
        const telechargement = page.waitForEvent('download');
        await etape.locator('[data-portrait-groupe="' + F.GC1 + '"] [data-portrait="produire"]').click();
        const fichier = await telechargement;
        const chemin = test.info().outputPath('portrait-definitif.pdf');
        await fichier.saveAs(chemin);
        await page.locator('#overlay-ui-dialogue button', { hasText: 'Il y est' }).click();
        const texte = await texteDuPdf(page, chemin);
        expect(texte).toMatch(/80 à 89\s%\s+3\n/);
        expect(texte).toContain('Aucune note livrée : 1 élève');
        await expect(nonProduits).toHaveText('Portrait non produit pour : groupe 00002. Il ne pourra plus l\'être après ce geste.');

        // « Ajouter une appréciation » : la fenêtre se ferme, rien n'est détruit, le trimestre s'ouvre à Labo › Bilan.
        const avant = await clesDuTrimestre(page);
        await rappel.locator('[data-cloture="ajouter-appreciation"]').click();
        await expect(fenetre).toHaveCount(0);
        await expect(page.locator('#modalBibliothequeTrimestres')).toBeHidden();
        // Rien n'est parti. (Ouvrir un trimestre en consultation y pose deux clés CALCULÉES, `calendrierComplet` et
        // `indicesCP` : c'est le comportement de l'application avant ce lot, il n'est pas jugé ici.)
        const apresOuverture = await clesDuTrimestre(page);
        avant.forEach((k) => expect(apresOuverture, k).toContain(k));
        expect(apresOuverture.filter((k) => !avant.includes(k)).sort()).toEqual([F.T + '_calendrierComplet', F.T + '_indicesCP']);
        expect(await page.evaluate(() => window.obtenirTrimestreId())).toBe(F.T);
        await expect(page.locator('body')).toHaveClass(/mode-archive/);
        await expect(page.locator('[data-bilan="arrivee"]')).toHaveText('Ajoute l\u2019appréciation ici, puis reviens à ton trimestre en cours pour reprendre «\u00a0Clore définitivement\u00a0».');
        await expect(page.locator('[data-bilan="clos"]')).toBeVisible();
        await expect(page.locator('#appreciation-zone').getByRole('button', { name: 'Importer un fichier d\u2019appréciation' })).toBeVisible();
        await capturer(page.locator('#bilan-conteneur-principal'), 'clos-arrivee-pour-l-appreciation');
        // La phrase reste tant que ce trimestre est à l'écran (elle sert après l'import) ; elle part avec lui.
        await page.evaluate(() => window.BilanReflexif.rendreInterface());
        await expect(page.locator('[data-bilan="arrivee"]')).toHaveCount(1);

        // L'appréciation ajoutée (posée ici en base : l'écran d'import est jugé par le banc du lot 1), on revient au
        // trimestre en cours et on reprend le geste : plus de rappel.
        await page.evaluate(async ({ k, v, actif }) => { await db.set(k, v); window.changerTrimestreActifV2(actif); }, { k: APPR_GC2, v: Object.assign(F.appreciation(F.GC2), { commentaires: null }), actif: F.ACTIF });
        await expect(page.locator('body')).not.toHaveClass(/mode-archive/);
        await page.evaluate(() => window.BilanReflexif.rendreInterface());
        await expect(page.locator('[data-bilan="arrivee"], [data-bilan="clos"]')).toHaveCount(0);
        fenetre = await ouvrirDefinitif(page);
        await expect(fenetre.locator('[data-etape="appreciation"]')).toHaveCount(0);

        // La destruction : sans fichier, sans portrait de plus (la phrase le dit, elle n'exige rien).
        await fenetre.locator('[data-cloture="refuser"]').click();
        await expect(fenetre.locator('[data-cloture-note="portraits-non-produits"]')).toContainText('groupe 00001, groupe 00002');
        await fenetre.locator('#cloture-nom-retape').fill('Automne 2031');
        await fenetre.locator('[data-cloture="clore"]').click();
        await expect(fenetre).toHaveCount(0);
        const reste = await page.evaluate(async (T) => (await db.keys()).concat(Object.keys(localStorage)).filter((k) => k.indexOf(T) !== -1), F.T);
        expect(reste).toEqual([]);
        expect(await page.evaluate(() => db.getSync('trimestres', []).map((t) => t.id))).toEqual([F.ACTIF]);
        expect(erreurs).toEqual([]);
    });

    test('une note corrigée par « Revoir les notes » est celle que le portrait porte', async ({ page }) => {
        const erreurs = await monter(page);
        const fenetre = await ouvrirDefinitif(page);
        const etape = fenetre.locator('[data-etape="portrait"]');
        const bouton = etape.locator('[data-portrait-groupe="' + F.GC1 + '"] [data-portrait="produire"]');
        await expect(bouton).toBeVisible();
        // Revoir : tant que la liste n'est pas confirmée de nouveau, le portrait attend.
        await fenetre.locator('[data-cloture="revoir-notes"]').click();
        await expect(etape.locator('.cloture-attente')).toBeVisible();
        await expect(bouton).toBeHidden();
        // Rose passe de 72 à 91 : la tranche « 70 à 79 % » se vide, « 90 à 100 % » en gagne une.
        await fenetre.locator('input[data-cloture-note-da="2031001"]').fill('91');
        await fenetre.locator('[data-cloture="confirmer-notes"]').click();
        await expect(bouton).toBeVisible();
        const telechargement = page.waitForEvent('download');
        await bouton.click();
        const fichier = await telechargement;
        const chemin = test.info().outputPath('portrait-notes-corrigees.pdf');
        await fichier.saveAs(chemin);
        await page.locator('#overlay-ui-dialogue button', { hasText: 'Il y est' }).click();
        const texte = await texteDuPdf(page, chemin);
        expect(texte).toMatch(/70 à 79\s%\s+0\n/);
        expect(texte).toMatch(/90 à 100\s%\s+1\n/);
        expect(erreurs).toEqual([]);
    });

    test('clos avant l\'inscription des notes : le rappel, les notes, le portrait (qui les attend), le fichier, la destruction', async ({ page }) => {
        const erreurs = await monter(page, { sans: { notes: true, appreciation: true } });
        const fenetre = await ouvrirDefinitif(page);
        await expect(fenetre.locator('[data-cloture-note="sans-appreciation"]')).toContainText('pour : groupe 00001, groupe 00002.');
        await expect(fenetre.locator('.cloture-etape-titre')).toHaveText(['1. Les notes finales', '2. Le portrait du groupe', '3. Garder un codex data anonymisé', '4. Ce qui est détruit, et ce qui ne l\'est pas']);
        const etape = fenetre.locator('[data-etape="portrait"]');
        await expect(etape.locator('.cloture-attente')).toHaveText('Confirme d\'abord les notes : le portrait les porte.');
        await expect(etape.locator('[data-portrait="produire"]').first()).toBeHidden();
        await fenetre.locator('[data-cloture="confirmer-notes"]').click();
        await expect(etape.locator('[data-portrait="produire"]').first()).toBeVisible();
        // Le rappel n'a rien retenu : on peut clore sans appréciation ni portrait.
        await fenetre.locator('[data-cloture="refuser"]').click();
        await fenetre.locator('#cloture-nom-retape').fill('Automne 2031');
        await expect(fenetre.locator('[data-cloture="clore"]')).toBeEnabled();
        // Échap : rien n'est détruit.
        await page.keyboard.press('Escape');
        await expect(fenetre).toHaveCount(0);
        expect((await clesDuTrimestre(page)).length).toBeGreaterThan(5);
        expect(erreurs).toEqual([]);
    });
});
