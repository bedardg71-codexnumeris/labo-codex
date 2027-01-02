import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { entrerDansLaDemo } from './harness/parcours-de-comparaison.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// « ANONYMISER ET FIGER » (1.325, 2 janv. 2027) — LE GESTE, DANS LE NAVIGATEUR
// =======================================================================
//
// La logique est jugée par tests/unit/anonymiser-et-figer-2027-01-02.test.js. Ce banc juge, sur la vraie page et la
// vraie base :
//   1. le parcours de la fenêtre, puis le stockage : plus un nom ni un DA du trimestre n'y reste ;
//   2. le trimestre figé : ni « Rouvrir » ni « Permission d'écriture » ; seuls le bilan et l'appréciation s'écrivent ;
//   3. la reprise d'une anonymisation interrompue, au démarrage ;
//   4. LES NOTES ET LES INDICES : un trimestre fait des données de la démonstration rend, après le geste, les mêmes
//      A, C, P et la même note pour chaque élève, recalculés par l'application.
// Tous les noms sont inventés.

const CLOS = 'a2031';
const ACTIF = 'h2032';
const NOMS = ['Latulipe', 'Tremblay', 'Éloïse', '2031001', '2031002', 'CONFIDENTIEL_TEMOIN'];

async function viderEtRecharger(page) {
    await page.evaluate(async () => {
        localStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => {
            const req = indexedDB.deleteDatabase('LaboCodexDB');
            req.onsuccess = req.onerror = req.onblocked = () => res();
            setTimeout(res, 1500);
        });
    });
    await recharger(page);
}
async function recharger(page) {
    await page.evaluate(async () => { if (window.db && db.flush) await db.flush(); });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
}

async function ouvrir(page) {
    page.setDefaultTimeout(15000);
    await page.setViewportSize({ width: 820, height: 1180 });   // iPad en portrait
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await viderEtRecharger(page);
    await page.evaluate(async ({ CLOS, ACTIF }) => {
        await db.set('trimestres', [{ id: ACTIF, nom: 'Hiver 2032', actif: true }, { id: CLOS, nom: 'Automne 2031', archive: true, dateFin: '2031-12-20' }]);
        await db.set('trimestreActif', ACTIF);
        await db.set('categoriesObservation', ['observations']);   // la catégorie « Analyse » compte comme une observation
        await db.set('cours', [{ id: 'C1', codeCours: '601-101-MQ', nomCours: 'Écriture et littérature' }]);
        await db.set(CLOS + '_groupesCours', [{ id: 'GC_A1', coursId: 'C1', groupeNum: '00001', nom: 'A2031-601-101-MQ-00001' }]);
        await db.set(CLOS + '_groupeEtudiants', [
            { id: 1, da: '2031001', prenom: 'Rose', nom: 'Latulipe', groupe: '00001', sa: 'Oui', caf: '' },
            { id: 2, da: '2031002', prenom: 'Éloïse', nom: 'Tremblay', groupe: '00001', sa: '', caf: '' }
        ]);
        await db.set(CLOS + '_productions', [{ id: 'P1', titre: 'Analyse de « Rose Latulipe »', type: 'sommative', ponderation: 20 }]);
        await db.set(CLOS + '_evaluationsSauvegardees', [
            { id: 'EV1', etudiantDA: '2031001', etudiantNom: 'Rose Latulipe', productionId: 'P1', groupeCoursId: 'GC_A1', noteFinale: 71, criteres: [], retroactionFinale: 'Bien, Rose. Éloïse Tremblay t\'aidera.' }
        ]);
        await db.set(CLOS + '_presences', [{ date: '2031-09-03', da: '2031002', statut: 'present' }]);
        await db.set(CLOS + '_indicesCP', { '2031001': { actuel: { C: 80, P: 71 } } });
        await db.set(CLOS + '_fichiersTravaux', [{ id: 'F1', etudiantDA: '2031001', productionId: 'P1', nomFichier: 'Latulipe_Rose_2031001.pdf', groupeCoursId: 'GC_A1', dateImport: '2031-10-02T14:00:00.000Z' }]);
        await db.set(CLOS + '_annotationsTravaux', [{ id: 'A1', fichierId: 'F1', etudiantDA: '2031001', productionId: 'P1', groupeCoursId: 'GC_A1', dateModification: '2031-10-03T09:00:00.000Z',
            pages: { 1: { stickers: [{ id: 'STK_1949000000000_1', autocollantId: 'obs-attention', x: 10, y: 20 }], shapes: [{ id: 'S1', type: 'errfr_accord', x: 1, y: 2 }] } } }]);
        await db.set(CLOS + '_confidentielEtudiants', { '2031001': { texte: 'CONFIDENTIEL_TEMOIN' } });
        await db.set(ACTIF + '_groupeEtudiants', [{ id: 11, da: '2032011', prenom: 'Florence', nom: 'Gauthier', groupe: '00001', sa: '', caf: '' }]);
        if (db.flush) await db.flush();
    }, { CLOS, ACTIF });
}

/** Tout ce que le navigateur garde, en un seul texte : IndexedDB, localStorage et cache mémoire. */
const toutLeStockage = (page) => page.evaluate(async () => {
    const morceaux = [];
    for (const k of await db.keys()) morceaux.push(k + '=' + JSON.stringify(await db.get(k, null)));
    for (const k of Object.keys(localStorage)) morceaux.push(k + '=' + localStorage.getItem(k));
    if (db.memoryCache) db.memoryCache.forEach((v, k) => morceaux.push(k + '=' + JSON.stringify(v)));
    return morceaux.join('\n');
});

async function ouvrirLaBibliotheque(page) {
    await page.evaluate(() => ouvrirBibliothequeTrimestreV2());
    const biblio = page.locator('#modalBibliothequeTrimestres');
    await expect(biblio).toBeVisible();
    return biblio;
}
const geste = (biblio, action) => biblio.locator('[data-action="' + action + '"][data-param="' + CLOS + '"]');

async function anonymiserParLaFenetre(page) {
    const biblio = await ouvrirLaBibliotheque(page);
    await geste(biblio, 'confirmerAnonymisation').dispatchEvent('click');
    const fenetre = page.locator('#overlay-cloture-trimestre');
    await expect(fenetre).toBeVisible();
    await fenetre.locator('[data-cloture="refuser"]').click();   // aucun fichier : il est offert, pas imposé
    await fenetre.locator('[data-cloture="preparer-anonymisation"]').click();
    await expect(fenetre.locator('[data-cloture-note="anonymisation-prete"]')).toBeVisible();
    return fenetre;
}

/** Ouvre à l'écran le trimestre clos (le geste « Consulter »), page rechargée : le bandeau et les gardes sont posés. */
async function consulter(page, id) {
    await page.evaluate((t) => { window.changerTrimestreActif(t); }, id);
    await recharger(page);
}

test.describe('Anonymiser et figer un trimestre clos', () => {
    test('⭐ la fenêtre rappelle la conservation, fait relire, demande le nom ; après le geste, plus un nom dans le stockage', async ({ page }) => {
        await ouvrir(page);
        expect(await toutLeStockage(page)).toContain('Latulipe');   // le témoin : les noms y sont AVANT
        const biblio = await ouvrirLaBibliotheque(page);
        await expect(geste(biblio, 'confirmerAnonymisation')).toHaveText('Anonymiser et figer…');
        await expect(geste(biblio, 'confirmerClotureDefinitive')).toHaveCount(1);   // il s'ajoute, il ne remplace pas
        await geste(biblio, 'confirmerAnonymisation').dispatchEvent('click');

        const fenetre = page.locator('#overlay-cloture-trimestre');
        await expect(fenetre.locator('#cloture-titre')).toHaveText('Anonymiser et figer le trimestre « Automne 2031 »');
        await expect(fenetre.locator('[data-cloture-note="conservation"]')).toContainText('combien de temps ton cégep exige de garder les noms');
        await expect(fenetre.locator('[data-cloture-note="anonymiser-detruit"]')).toContainText('les productions déposées');
        const bouton = fenetre.locator('[data-cloture="clore"]');
        await expect(bouton).toHaveText('Anonymiser et figer');
        await expect(bouton).toBeDisabled();
        await expect(fenetre.locator('[data-cloture="preparer-anonymisation"]')).toBeHidden();   // le fichier se décide d'abord

        await fenetre.locator('[data-cloture="refuser"]').click();
        await fenetre.locator('[data-cloture="preparer-anonymisation"]').click();
        await expect(fenetre.locator('[data-cloture-note="anonymisation-prete"]')).toHaveText('Prêt : 2 élèves recevront un surnom.');
        // Le titre d'une production porte un nom d'élève (un conte) : il se relit au lieu d'être remplacé sans le dire.
        await expect(fenetre.locator('[data-etape="anonymiser"] .cloture-passages')).toContainText('Rose');
        expect(await toutLeStockage(page)).toContain('Latulipe');   // préparer n'écrit rien
        await page.screenshot({ path: test.info().outputPath('anonymiser-et-figer.png'), fullPage: false });

        await fenetre.locator('#cloture-nom-retape').fill('Automne 2032');
        await expect(bouton).toBeDisabled();
        await fenetre.locator('#cloture-nom-retape').fill('Automne 2031');
        await expect(bouton).toBeEnabled();
        await bouton.click();
        await expect(fenetre).toHaveCount(0);

        const reste = await toutLeStockage(page);
        NOMS.forEach((n) => expect(reste, n).not.toContain(n));
        expect(reste).toContain('Gauthier');   // l'actif est intact
        const etat = await page.evaluate((CLOS) => ({
            fiche: db.getSync('trimestres', []).find((t) => t.id === CLOS),
            eleves: db.getSync(CLOS + '_groupeEtudiants', []),
            evaluations: db.getSync(CLOS + '_evaluationsSauvegardees', []),
            productions: db.getSync(CLOS + '_fichiersTravaux', 'ABSENT'),
            annotations: db.getSync(CLOS + '_annotationsTravaux', []),
            enCours: db.getSync('_anonymisationEnCours', 'ABSENT')
        }), CLOS);
        expect(etat.fiche.anonymise.eleves).toBe(2);
        expect(etat.fiche.archive).toBe(true);
        expect(etat.eleves).toHaveLength(2);
        etat.eleves.forEach((e) => expect(e.da).toMatch(/^E-[A-Z0-9]{8}$/));
        expect(etat.eleves.filter((e) => e.sa === 'Oui')).toHaveLength(1);
        expect(etat.evaluations[0].noteFinale).toBe(71);
        expect(etat.evaluations[0].etudiantDA).toBe(etat.eleves.find((e) => e.sa === 'Oui').da);
        // La fiche de la production reste, réduite : elle relie encore l'élève, la production et ses tampons.
        const rose = etat.eleves.find((e) => e.sa === 'Oui').da;
        expect(etat.productions).toEqual([{ etudiantDA: rose, blobStatut: 'manquant', id: 'F1', productionId: 'P1', groupeCoursId: 'GC_A1', dateImport: '2031-10-02T14:00:00.000Z' }]);
        expect(etat.annotations[0].pages['1'].shapes).toEqual([{ type: 'errfr_accord' }]);
        expect(etat.enCours).toBe('ABSENT');

        // La bibliothèque : la rangée le dit ; ni « Rouvrir » ni le geste une seconde fois ; « Clore définitivement… » reste.
        const apres = page.locator('#modalBibliothequeTrimestres');
        await expect(apres).toContainText('Anonymisé');
        await expect(geste(apres, 'confirmerDesarchivage')).toHaveCount(0);
        await expect(geste(apres, 'confirmerAnonymisation')).toHaveCount(0);
        await expect(geste(apres, 'confirmerClotureDefinitive')).toHaveCount(1);
        expect(await page.evaluate((CLOS) => window.desarchiverTrimestre(CLOS), CLOS)).toMatchObject({ success: false, error: 'Ce trimestre est anonymisé et figé : il ne se rouvre plus.' });
    });

    test('le trimestre figé : le bandeau le dit, « Permission d\'écriture » n\'est plus offerte, seuls le bilan et l\'appréciation s\'écrivent', async ({ page }) => {
        await ouvrir(page);
        // TÉMOIN : clos avec ses noms, « Permission d'écriture » est offerte et lève le refus.
        await consulter(page, CLOS);
        await expect(page.locator('#bandeau-archive')).toContainText('LECTURE SEULE');
        await expect(page.locator('#checkbox-ecriture-temp').locator('xpath=ancestor::label')).toBeVisible();
        // `forcer` : la case cochée par son geste, puis la classe posée de force, comme si on contournait l'écran.
        const ecrire = (nomCle, valeur, forcer) => page.evaluate(({ nomCle, valeur, forcer }) => {
            if (forcer) { window.basculerModeEcritureTemp(true); document.body.classList.add('mode-ecriture-temp'); }
            const r = window.sauvegarderDonneesSelonMode(nomCle, valeur);
            document.body.classList.remove('mode-ecriture-temp');
            return r;
        }, { nomCle, valeur, forcer: !!forcer });
        const presence = (jour) => [{ date: jour, da: '2031002', statut: 'present' }];
        const presences = () => page.evaluate((CLOS) => JSON.stringify(db.getSync(CLOS + '_presences', null)), CLOS);
        // TÉMOIN : avant le geste, le lecteur des traces retrouve le tampon sous le DA.
        const tracesDe = (qui) => page.evaluate((qui) => JSON.stringify(window.TableauCibles.tracesDesProductions(qui)), qui);
        expect(await tracesDe('2031001')).toContain('obs-attention');
        // TÉMOIN : avant le geste, un fichier « manquant » se dit manquant.
        const motManquant = () => page.evaluate(() => window.travauxVisionneuse.motsSansFichier('manquant'));
        expect(await motManquant()).toContain('Fichier manquant');
        expect(await ecrire('presences', presence('2031-09-10'), false)).toBe(false);
        await expect(page.getByText(/Non enregistré : ce trimestre est clos, en lecture seule/)).toBeVisible();   // TÉMOIN du refus d'avant
        expect(await presences()).not.toContain('2031-09-10');
        expect(await ecrire('presences', presence('2031-09-10'), true)).not.toBe(false);
        expect(await presences()).toContain('2031-09-10');

        await consulter(page, ACTIF);
        const fenetre = await anonymiserParLaFenetre(page);
        await fenetre.locator('#cloture-nom-retape').fill('Automne 2031');
        await fenetre.locator('[data-cloture="clore"]').click();
        await expect(fenetre).toHaveCount(0);

        await consulter(page, CLOS);
        await expect(page.locator('#bandeau-archive')).toContainText('ANONYMISÉ ET FIGÉ');
        await expect(page.locator('#bandeau-archive')).toContainText('Les productions déposées ont été retirées');
        await expect(page.locator('#checkbox-ecriture-temp').locator('xpath=ancestor::label')).toBeHidden();
        expect(await ecrire('presences', presence('2031-09-11'), false)).toBe(false);
        // A39 : le refus ne conseille plus une case qui n'est plus offerte.
        await expect(page.getByText(/Non enregistré : ce trimestre est anonymisé et figé\. Seuls le bilan et/)).toBeVisible();
        await expect(page.getByText(/coche « Permission/)).toHaveCount(0);
        expect(await ecrire('presences', presence('2031-09-11'), true)).toBe(false);   // la permission ne lève plus rien
        expect(await presences()).not.toContain('2031-09-11');
        expect(await ecrire('autoreflexionBilan', { texte: 'BILAN_TEMOIN' }, false)).not.toBe(false);   // le bilan s'écrit encore
        expect(await page.evaluate((CLOS) => JSON.stringify(db.getSync(CLOS + '_autoreflexionBilan', null)), CLOS)).toContain('BILAN_TEMOIN');
        await page.screenshot({ path: test.info().outputPath('trimestre-fige.png'), fullPage: false });

        // Décision de Grégoire (2 janv. 2027, 8 h 57) : les tampons restent lisibles. Le lecteur de « Traces
        // d'apprentissage » les retrouve sous le nouvel identifiant de l'élève, par la fiche réduite de la production.
        const rose = await page.evaluate((CLOS) => db.getSync(CLOS + '_groupeEtudiants', []).find((e) => e.sa === 'Oui').da, CLOS);
        expect(rose).toMatch(/^E-/);
        const traces = await tracesDe(rose);
        expect(traces).toContain('"productionId":"P1"');
        expect(traces).toContain('obs-attention');
        expect(await tracesDe('2031001')).toBe('[]');

        // A38 (validé le 2 janv. 2027, 9 h 19) : ouverte dans Annoter, la production dit qu'elle a été retirée à
        // l'anonymisation, et non que son fichier manque.
        expect(await motManquant()).toBe('Cette production a été retirée quand le trimestre a été anonymisé. Ses évaluations et ses traces restent.');
        await page.evaluate(() => window.travauxUI.ouvrirFichier('F1'));
        await page.waitForFunction(() => (window.travauxVisionneuse.getFichierActuel() || {}).id === 'F1');
        expect(await page.evaluate(() => window.travauxVisionneuse.raisonSansFichier())).toBe('manquant');
        await page.setViewportSize({ width: 1366, height: 900 });
        const rappel = page.locator('[data-action="backupReminder.fermerPlusTard"]');
        if (await rappel.count()) await rappel.first().click();
        await expect(rappel).toHaveCount(0);
        await page.screenshot({ path: test.info().outputPath('annoter-production-retiree.png'), fullPage: false });
    });

    test('une anonymisation interrompue est reprise au démarrage', async ({ page }) => {
        await ouvrir(page);
        // Le plan est rangé, puis l'écriture tombe à la deuxième clé : l'onglet « se ferme » (rechargement).
        const issue = await page.evaluate(async (CLOS) => {
            const session = await window.AnonymiserTrimestre.preparer(CLOS);
            const vrai = db.set.bind(db);
            let restant = 2;
            db.set = async (k, v) => { if (k !== '_anonymisationEnCours' && restant-- <= 0) throw new Error('PANNE_TEMOIN'); return vrai(k, v); };
            const r = await window.AnonymiserTrimestre.appliquer(CLOS, session, {});
            db.set = vrai;
            return { code: r.code, marque: !!db.getSync('trimestres', []).find((t) => t.id === CLOS).anonymise };
        }, CLOS);
        expect(issue).toEqual({ code: 'ecriture', marque: false });
        expect(await toutLeStockage(page)).toContain('Latulipe');   // à moitié fait : des noms restent

        await recharger(page);
        await expect.poll(() => page.evaluate((CLOS) => !!(db.getSync('trimestres', []).find((t) => t.id === CLOS) || {}).anonymise, CLOS)).toBe(true);
        await expect.poll(() => page.evaluate(() => db.getSync('_anonymisationEnCours', 'ABSENT'))).toBe('ABSENT');
        const reste = await toutLeStockage(page);
        NOMS.forEach((n) => expect(reste, n).not.toContain(n));
    });
});

test.describe('Les notes et les indices d\'un trimestre anonymisé', () => {
    // Le trimestre de la DÉMONSTRATION, réécrit sur place par le moteur du geste (`construireSurPlace`, les mêmes clés
    // que `AnonymiserTrimestre.clesDuTrimestre`) : c'est le seul trimestre complet (pratique, grilles, présences,
    // évaluations) que le banc ait sous la main, et il est ouvert : ses indices se recalculent. Le geste lui-même, ses
    // refus et son écriture sont jugés plus haut, sur un trimestre clos.
    test('⭐ A, C, P et la note de chaque élève sont les mêmes après la réécriture, recalculés par l\'application', async ({ page }) => {
        test.setTimeout(180000);
        page.setDefaultTimeout(30000);
        await entrerDansLaDemo(page);

        const mesurer = () => page.evaluate(async () => {
            // Les indices rangés partent d'abord : l'application les recalcule avec ce qu'elle lit.
            for (const k of await db.keys()) { if (/^demo_indices/.test(k)) await db.remove(k); }
            if (typeof window.calculerEtSauvegarderIndicesAssiduite === 'function') window.calculerEtSauvegarderIndicesAssiduite();
            if (typeof window.calculerEtStockerIndicesCP === 'function') window.calculerEtStockerIndicesCP();
            return db.getSync('demo_groupeEtudiants', []).map((e) => {
                const i = window.calculerTousLesIndices(e.da) || {};
                let note = null;
                try { const d = window.calculerDetailsNoteFinale(e.da); note = d ? JSON.stringify([d.noteFinale, d.note, d.noteSur100, d.niveau]) : null; } catch (err) { note = 'ERREUR ' + err.message; }
                return { da: String(e.da), ligne: JSON.stringify({ groupe: e.groupe, A: i.A, C: i.C, P: i.P, note: note }) };
            });
        });
        const avant = await mesurer();
        // La mesure mesure quelque chose : des élèves, des indices calculés et différents d'un élève à l'autre.
        expect(avant.length).toBeGreaterThanOrEqual(10);
        const calcules = (m) => m.filter((x) => /"A":\d/.test(x.ligne) && /"C":[1-9]/.test(x.ligne) && /"P":[1-9]/.test(x.ligne));
        expect(calcules(avant).length).toBeGreaterThanOrEqual(8);
        expect(new Set(calcules(avant).map((x) => x.ligne)).size).toBeGreaterThan(3);

        const ecrit = await page.evaluate(async () => {
            const donnees = {};
            for (const k of await window.AnonymiserTrimestre.clesDuTrimestre('demo')) {
                const v = await db.get(k, null);
                if (v !== null && v !== undefined) donnees[k] = v;
            }
            const session = window.CodexDataAnonyme.construireSurPlace({ trimestre: 'demo', donnees: donnees }, {});
            const controle = window.CodexDataAnonyme.controler(session);
            for (const k of session.aDetruire) await db.remove(k);
            for (const k of Object.keys(session.donnees)) await db.set(k, session.donnees[k]);
            if (db.flush) await db.flush();
            return { controle: controle, eleves: session.rapport.comptes.eleves };
        });
        expect(ecrit.controle).toMatchObject({ das: 0, noms: [] });
        expect(ecrit.eleves).toBe(avant.length);
        await recharger(page);
        await expect(page.locator('body')).toHaveClass(/mode-demo/);

        const apres = await mesurer();
        // Aucune table ne relie l'ancien DA au nouvel identifiant : les élèves se comparent comme un ensemble.
        expect(apres.map((x) => x.ligne).sort()).toEqual(avant.map((x) => x.ligne).sort());
        const anciens = new Set(avant.map((x) => x.da));
        apres.forEach((x) => { expect(x.da).toMatch(/^E-[A-Z0-9]{8}$/); expect(anciens.has(x.da)).toBe(false); });
    });
});
