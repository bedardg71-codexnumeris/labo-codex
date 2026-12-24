import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// ═══════════════════════════════════════════════════════════════════════════════════════════
// #291, 1.296 LOT A — COMPARER DEUX EXEMPLAIRES, RÉUNIR DEUX GRILLES IDENTIQUES, dans le vrai index.html.
// Consigne : plans de travail/CONSIGNE-2026-12-23-reunir-et-partager.md, lot A.
//
// 1. LA PREUVE DES NOTES (condition de sortie du lot). Dans la démo, la grille la plus employée reçoit une
//    jumelle (mêmes critères, identifiants neufs, comme `dupliquerGrille` les pose), ses cartouches aussi, et
//    une partie des productions et de leurs évaluations sont posées sur la jumelle. On relève, pour chaque
//    groupe-cours d'enseignement, chaque élève et CHAQUE pratique offerte dans le trimestre : le détail entier
//    de la note finale (`calculerDetailsNoteFinale`), les indices simulés (`simulerIndices`), les indices du
//    groupe ; et pour chaque évaluation sa note et son niveau. On réunit PAR L'ÉCRAN (Comparer, Réunir, les
//    deux fenêtres). On relève de nouveau : tout est égal, mot pour mot.
// 2. L'écran : le bandeau offre « Comparer » ; deux grilles différentes ne s'offrent pas à la réunion ; un
//    groupe de trois se compare deux à la fois ; une échelle se compare sans « Réunir » ; un trimestre clos
//    n'offre pas « Réunir » ; les refus n'écrivent rien.
// 3. L'aller-retour par le codex : après la réunion, le codex écrit puis rouvert dans un espace neuf rend les
//    mêmes évaluations, productions et grilles.
// Données fictives (la démo, et des noms inventés). `CAPTURES_291=<dossier>` écrit les captures.
// ═══════════════════════════════════════════════════════════════════════════════════════════

const CAPTURES = process.env.CAPTURES_291 || '';
const capture = async (page, nom) => { if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, nom + '.png') }); };

async function ouvrir(page) {
    const erreurs = [];
    page.setDefaultTimeout(15000);
    page.on('pageerror', (e) => erreurs.push('pageerror: ' + e.message));
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    return erreurs;
}

/** Le relevé des notes : chaque groupe-cours d'enseignement, chaque élève, chaque pratique offerte ; chaque évaluation. */
async function relever(page) {
    return page.evaluate(async () => {
        const attendre = (ms) => new Promise((res) => setTimeout(res, ms));
        const cours = db.getSync('cours', []) || [];
        const estService = (gc) => (cours.find((c) => c.id === gc.coursId) || {}).nature === 'service';
        const pratiques = (db.getSync(cle('pratiquesConfigurables'), []) || []).map((p) => p.id);
        const releve = { groupes: {}, evaluations: {} };
        for (const gc of (db.getSync(cle('groupesCours'), []) || []).filter((g) => !estService(g))) {
            await window.changerGroupeCoursActifV2(gc.id);
            await attendre(800);
            const parEleve = {};
            for (const e of (obtenirEtudiantsCoursActif() || [])) {
                const indices = calculerTousLesIndices(e.da) || {};
                const parPratique = {};
                for (const id of pratiques) {
                    let details = null; let simules = null;
                    try { details = calculerDetailsNoteFinale(e.da, id); } catch (err) { details = 'erreur: ' + err.message; }
                    try { simules = simulerIndices(e.da, id); } catch (err) { simules = 'erreur: ' + err.message; }
                    parPratique[id] = { details, simules };
                }
                // Ce qui se lit CRITÈRE PAR CRITÈRE : c'est là qu'un critère orphelin se verrait (la note finale, elle,
                // se lit sur `noteFinale` et ne le verrait pas : break-test du 23 déc.).
                const parCritere = {};
                const lectures = {
                    objetSuivi: () => lireObjetSuivi(e.da), objetSuiviCriteres: () => lireObjetSuivi(e.da, 'criteres'),
                    forcesDefis: () => diagnostiquerForcesChallenges(e.da), ipb: () => calculerIPB(e.da),
                    moyennes: () => calculerMoyennesCriteres(e.da), defi: () => identifierDefiSpecifique(e.da)
                };
                for (const nom of Object.keys(lectures)) {
                    try { parCritere[nom] = lectures[nom](); } catch (err) { parCritere[nom] = 'erreur: ' + err.message; }
                }
                parEleve[e.da] = { details: calculerDetailsNoteFinale(e.da), C: indices.C, P: indices.P, parPratique, parCritere };
            }
            releve.groupes[gc.id] = { pratiqueId: gc.pratiqueId, eleves: parEleve };
        }
        // Chaque évaluation : sa note remise, et la note que le CALCUL ACTUEL lui donne en relisant ses critères dans
        // sa grille (`noteDuCalculActuel`, la règle de #1080) : un critère qui ne se retrouve plus la ferait bouger.
        const grilles = db.getSync(cle('grillesTemplates'), []) || [];
        (db.getSync(cle('evaluationsSauvegardees'), []) || []).forEach((ev) => {
            const calcul = window.noteDuCalculActuel(ev, grilles.find((g) => g.id === ev.grilleId) || null, window.resoudreEchelleEvaluation(ev.echelleId));
            releve.evaluations[ev.id] = [ev.noteFinale, ev.niveauFinal, ev.verrouillee, ev.productionId, ev.etudiantDA,
                calcul.calculable, calcul.raison, calcul.pourcentage, calcul.niveauGlobal,
                // La portée, sans l'identifiant des critères : c'est lui que la réunion change, et lui seul.
                JSON.parse(JSON.stringify(calcul.portee, (k, v) => (k === 'id' || k === 'critereId' ? undefined : v)))];
        });
        releve.pratiques = pratiques;
        return JSON.parse(JSON.stringify(releve));
    });
}

/** Le geste, par l'écran : la bibliothèque des grilles, « Comparer », « Réunir », le codex décliné, la confirmation. */
async function reunirParLEcran(page, nomDuGroupe) {
    await page.evaluate(async () => { await afficherBibliothequeGrilles(); });
    const groupe = page.locator('.biblio-doublon-groupe', { hasText: nomDuGroupe });
    await expect(groupe).toBeVisible();
    await groupe.getByRole('button', { name: 'Comparer' }).first().click();
    const fenetre = page.locator('#overlay-comparer-doublons');
    await expect(fenetre).toBeVisible();
    await expect(fenetre.locator('.comparer-verdict')).toHaveText('Ces deux grilles sont identiques.');
    await fenetre.getByRole('button', { name: 'Réunir' }).click();
    // Sans codex actif, la proposition paraît d'abord ; on la décline (le bouton du milieu), puis on confirme.
    const sansCodex = page.getByRole('button', { name: /^Réunir sans / });
    await expect(sansCodex).toBeVisible();
    await sansCodex.click();
    const confirmation = page.getByRole('dialog').filter({ hasText: 'Réunir ces deux grilles ?' });
    await expect(confirmation).toBeVisible();
    return confirmation;
}

test.describe('#291 · réunir deux grilles identiques', () => {
    test.use({ viewport: { width: 1180, height: 820 } });

    test('LA PREUVE : dans la démo, aucune note ne bouge, pour chaque élève et chaque pratique offerte', async ({ page }) => {
        test.setTimeout(300000);
        const erreurs = await ouvrir(page);
        const semis = await page.evaluate(async () => {
            const attendre = (ms) => new Promise((res) => setTimeout(res, ms));
            await window.activerModeDemo();
            await attendre(1500);
            const grilles = db.getSync(cle('grillesTemplates'), []) || [];
            const evaluations = db.getSync(cle('evaluationsSauvegardees'), []) || [];
            const productions = db.getSync(cle('productions'), []) || [];
            const compte = (g) => evaluations.filter((e) => e.grilleId === g.id).length;
            const source = grilles.slice().sort((x, y) => compte(y) - compte(x))[0];
            // La jumelle, comme `dupliquerGrille` la poserait (critères copiés, identifiants neufs), sous le même nom.
            const table = {};
            const jumelle = JSON.parse(JSON.stringify(source));
            jumelle.id = 'GRILLE_JUMELLE_291';
            jumelle.dateCreation = '2026-12-01T10:00:00.000Z';
            jumelle.inspireDe = { nom: source.nom, auteur: 'Autrice Fictive', date: '2026-12-01', sourceId: source.id };
            // L'identifiant d'un critère porte sa date de naissance, et le calcul la lit (`_naissanceDuCritere`) : la
            // jumelle naît une minute après l'original, AVANT les évaluations, comme une copie faite en début de trimestre.
            jumelle.criteres.forEach((c, i) => {
                const naissance = Number((/^CR_?(\d{12,14})/.exec(c.id) || [])[1]);
                table[c.id] = 'CR_' + (naissance + 60000) + '_' + i + '_j291';
                c.id = table[c.id];
            });
            // Ses cartouches, jumelles aussi.
            const cartouches = db.getSync(cle('cartouches_' + source.id), []) || [];
            const tableCartouches = {};
            const cartouchesJumelles = cartouches.map((c, i) => {
                const copie = JSON.parse(JSON.stringify(c));
                tableCartouches[c.id] = 'CART_JUMELLE_291_' + i;
                copie.id = tableCartouches[c.id];
                copie.grilleId = jumelle.id;
                copie.criteres = (copie.criteres || []).map((cr) => Object.assign({}, cr, { id: table[cr.id] || cr.id }));
                const commentaires = {};
                Object.keys(copie.commentaires || {}).forEach((k) => {
                    const id = Object.keys(table).sort((x, y) => y.length - x.length).find((x) => k.indexOf(x + '_') === 0);
                    commentaires[id ? table[id] + k.slice(id.length) : k] = copie.commentaires[k];
                });
                copie.commentaires = commentaires;
                return copie;
            });
            // Une production sur trois de la grille source passe sur la jumelle, avec ses évaluations.
            const deLaSource = productions.filter((p) => p.grilleId === source.id);
            const deplacees = new Set(deLaSource.filter((p, i) => i % 3 === 0).map((p) => p.id));
            let nbEvaluations = 0;
            evaluations.forEach((ev) => {
                if (ev.grilleId !== source.id || !deplacees.has(ev.productionId)) return;
                nbEvaluations++;
                ev.grilleId = jumelle.id;
                (ev.criteres || []).forEach((c) => { if (table[c.critereId]) c.critereId = table[c.critereId]; });
                ['pointsAnalytiques', 'donneesAlgorithmiques'].forEach((champ) => {
                    if (!ev[champ]) return;
                    const neuf = {};
                    Object.keys(ev[champ]).forEach((k) => { neuf[table[k] || k] = ev[champ][k]; });
                    ev[champ] = neuf;
                });
                if (typeof ev.critereRepriseCiblee === 'string' && table[ev.critereRepriseCiblee]) ev.critereRepriseCiblee = table[ev.critereRepriseCiblee];
                if (tableCartouches[ev.cartoucheId]) ev.cartoucheId = tableCartouches[ev.cartoucheId];
            });
            productions.forEach((p) => { if (deplacees.has(p.id)) p.grilleId = jumelle.id; });
            // security-ok: jeu d'essai d'un test, bâti sur la démo fictive, aucune source externe.
            await db.set(cle('grillesTemplates'), grilles.concat([jumelle]));
            // security-ok: jeu d'essai d'un test, bâti sur la démo fictive, aucune source externe.
            await db.set(cle('cartouches_' + jumelle.id), cartouchesJumelles);
            // security-ok: jeu d'essai d'un test, bâti sur la démo fictive, aucune source externe.
            await db.set(cle('evaluationsSauvegardees'), evaluations);
            // security-ok: jeu d'essai d'un test, bâti sur la démo fictive, aucune source externe.
            await db.set(cle('productions'), productions);
            if (typeof invaliderCacheLecture === 'function') invaliderCacheLecture();
            return { sourceId: source.id, nom: source.nom, nbSource: compte(source), nbJumelle: nbEvaluations, nbProductions: deplacees.size,
                nbCartouches: cartouches.length, avecAlgo: evaluations.some((e) => e.grilleId === jumelle.id && Object.keys(e.donneesAlgorithmiques || {}).length > 0) };
        });
        // Le semis porte bien de quoi prouver : des évaluations des deux côtés, plus du côté de la source.
        expect(semis.nbJumelle, 'évaluations posées sur la jumelle').toBeGreaterThan(3);
        expect(semis.nbSource, 'évaluations restées sur la source').toBeGreaterThan(semis.nbJumelle);
        expect(semis.nbProductions).toBeGreaterThan(0);

        const avant = await relever(page);
        // Le relevé porte bien des notes : sans cela, deux relevés vides seraient « égaux ».
        const groupes = Object.keys(avant.groupes);
        expect(groupes.length).toBeGreaterThanOrEqual(2);
        expect(avant.pratiques.length, 'pratiques offertes dans le trimestre').toBeGreaterThanOrEqual(2);
        for (const g of groupes) {
            const eleves = Object.values(avant.groupes[g].eleves);
            expect(eleves.length, `élèves de ${g}`).toBeGreaterThan(0);
            expect(eleves.some((e) => typeof e.P === 'number'), `indice P dans ${g}`).toBe(true);
        }
        expect(Object.values(avant.groupes).some((g) => Object.values(g.eleves).some((e) => e.details && typeof e.details.noteFinale === 'number'))).toBe(true);
        expect(Object.keys(avant.evaluations).length).toBeGreaterThan(50);
        expect(Object.values(avant.evaluations).filter((e) => e[5] === true).length, 'évaluations dont le calcul actuel rend une note').toBeGreaterThan(50);
        const unEleve = Object.values(avant.groupes[groupes[0]].eleves)[0];
        expect(Object.values(unEleve.parCritere).filter((v) => typeof v === 'string'), 'lectures par critère en erreur').toEqual([]);

        const confirmation = await reunirParLEcran(page, semis.nom);
        await expect(confirmation).toContainText('Aucune note ne change.');
        await expect(confirmation).toContainText(`${semis.nbJumelle} évaluations et ${semis.nbProductions} production`);
        await capture(page, 'confirmation-1180-clair');
        await confirmation.getByRole('button', { name: 'Réunir' }).click();
        // Le geste est fini quand plus aucune évaluation n'est sur la jumelle (les deux écritures sont annoncées).
        await expect.poll(() => page.evaluate(() => (db.getSync(cle('productions'), []) || []).filter((p) => p.grilleId === 'GRILLE_JUMELLE_291').length
            + (db.getSync(cle('evaluationsSauvegardees'), []) || []).filter((e) => e.grilleId === 'GRILLE_JUMELLE_291').length), { timeout: 15000 }).toBe(0);
        await expect(page.locator('#overlay-comparer-doublons')).toHaveCount(0);

        const etat = await page.evaluate((sourceId) => {
            const evaluations = db.getSync(cle('evaluationsSauvegardees'), []) || [];
            const grille = (db.getSync(cle('grillesTemplates'), []) || []).find((g) => g.id === sourceId);
            const ids = new Set(grille.criteres.map((c) => c.id));
            const cartouches = new Set((db.getSync(cle('cartouches_' + sourceId), []) || []).map((c) => c.id));
            const texte = JSON.stringify(evaluations.map((e) => Object.assign({}, e, { journal: null })));
            return {
                surJumelle: evaluations.filter((e) => e.grilleId === 'GRILLE_JUMELLE_291').length,
                productionsSurJumelle: (db.getSync(cle('productions'), []) || []).filter((p) => p.grilleId === 'GRILLE_JUMELLE_291').length,
                jumelleReste: (db.getSync(cle('grillesTemplates'), []) || []).some((g) => g.id === 'GRILLE_JUMELLE_291'),
                cartouchesJumellesRestent: (db.getSync(cle('cartouches_GRILLE_JUMELLE_291'), []) || []).length,
                citeEncore: texte.indexOf('JUMELLE_291') !== -1 || texte.indexOf('_j291') !== -1,
                journal: evaluations.filter((e) => (e.journal || []).some((j) => j.action === 'grille_reunie')).length,
                criteresRetrouves: evaluations.filter((e) => e.grilleId === sourceId).every((e) => (e.criteres || []).every((c) => ids.has(c.critereId))),
                cartouchesRetrouvees: evaluations.filter((e) => e.grilleId === sourceId && e.cartoucheId).every((e) => cartouches.has(e.cartoucheId))
            };
        }, semis.sourceId);
        expect(etat).toEqual({ surJumelle: 0, productionsSurJumelle: 0, jumelleReste: true, cartouchesJumellesRestent: semis.nbCartouches,
            citeEncore: false, journal: semis.nbJumelle, criteresRetrouves: true, cartouchesRetrouvees: true });

        const apres = await relever(page);
        expect(Object.keys(apres.groupes)).toEqual(groupes);
        for (const g of groupes) {
            for (const da of Object.keys(avant.groupes[g].eleves)) {
                expect(apres.groupes[g].eleves[da], `groupe-cours ${g}, élève ${da}`).toEqual(avant.groupes[g].eleves[da]);
            }
        }
        expect(apres.evaluations, 'la note et le niveau de chaque évaluation').toEqual(avant.evaluations);
        expect(erreurs).toEqual([]);
    });

    /** Un trimestre témoin : trois grilles du même nom (A et B identiques, C différente), deux échelles du même nom. */
    async function semer(page, options) {
        await page.evaluate(async (o) => {
            const t = 't291';
            // security-ok: jeu d'essai littéral d'un test, aucune source externe.
            window.trimestreActif = t;
            window.db.setSync('trimestreActif', t);
            window.db.setSync('trimestres', [{ id: t, nom: 'Trimestre témoin', annee: 2026, session: 'A', actif: true }]);
            const c = (k) => t + '_' + k;
            const niveaux = [{ code: 'I', nom: 'Incomplet', min: 0, max: 59.99, valeurCalcul: 40 }, { code: 'D', nom: 'Développement', min: 60, max: 74.99, valeurCalcul: 65 },
                { code: 'M', nom: 'Maîtrise', min: 75, max: 89.99, valeurCalcul: 80 }, { code: 'E', nom: 'Étendu', min: 90, max: 100, valeurCalcul: 95 }];
            // Les critères de B naissent une minute après ceux de A (ou en 2027 : après les évaluations).
            const naissanceB = o.copieTardive ? 1800000000000 : 1756000060000;
            const criteres = (naissance, suffixe, ponderations) => ['Contenu', 'Organisation', 'Langue'].map((nom, i) => (
                { id: 'CR_' + naissance + '_' + i + '_' + suffixe, nom, type: 'holistique', ponderation: ponderations[i], description: 'Description de ' + nom }));
            const A = { id: 'GRILLE_291_A', nom: 'Grille témoin', type: 'holistique', dansBibliotheque: true, dateCreation: '2026-08-24T10:00:00.000Z', dateModification: '2026-08-24T10:00:00.000Z', criteres: criteres(1756000000000, 'a', [50, 30, 20]) };
            const B = { id: 'GRILLE_291_B', nom: 'Grille témoin', type: 'holistique', dansBibliotheque: true, dateCreation: '2026-08-24T10:01:00.000Z', dateModification: '2026-09-02T10:00:00.000Z',
                inspireDe: { nom: 'Grille témoin', auteur: 'Autrice Fictive', date: '2026-08-24', sourceId: 'GRILLE_291_A' }, criteres: criteres(naissanceB, 'b', [50, 30, 20]) };
            const C = { id: 'GRILLE_291_C', nom: 'Grille témoin', type: 'holistique', dansBibliotheque: true, dateCreation: '2026-09-10T10:00:00.000Z', criteres: criteres(1757000000000, 'c', [40, 40, 20]) };
            // security-ok: jeu d'essai littéral d'un test, aucune source externe.
            await db.set(c('grillesTemplates'), [A, B, C]);
            // security-ok: jeu d'essai littéral d'un test, aucune source externe.
            await db.set('bibliothequeGrilles', []);
            // security-ok: jeu d'essai littéral d'un test, aucune source externe.
            await db.set(c('echellesTemplates'), [{ id: 'ECH_291', nom: 'Échelle témoin', niveaux, seuilSuffisance: 'D', seuilMaitrise: 'M', dansBibliotheque: true },
                { id: 'ECH_291_BIS', nom: 'Échelle témoin', niveaux: niveaux.map((n) => Object.assign({}, n, n.code === 'M' ? { valeurCalcul: 82 } : {})), seuilSuffisance: 'D', seuilMaitrise: 'M', dansBibliotheque: true }]);
            const eleves = [['T29101', 'Aurélie', 'Fictive'], ['T29102', 'Bastien', 'Inventé'], ['T29103', 'Camille', 'Témoin']];
            // security-ok: jeu d'essai littéral d'un test, aucune source externe.
            await db.set(c('groupeEtudiants'), eleves.map(([da, prenom, nom]) => ({ da, prenom, nom, groupe: '01' })));
            // security-ok: jeu d'essai littéral d'un test, aucune source externe.
            await db.set(c('productions'), [{ id: 'PROD_291_1', titre: 'Analyse 1', grilleId: 'GRILLE_291_A', echelleId: 'ECH_291', ponderation: 50 },
                { id: 'PROD_291_2', titre: 'Analyse 2', grilleId: 'GRILLE_291_B', echelleId: 'ECH_291', ponderation: 50 }]);
            const ev = (id, i, grille, productionId, n, note, niveau) => ({
                id, etudiantDA: eleves[i][0], etudiantNom: eleves[i][1] + ' ' + eleves[i][2], groupe: '01', productionId, productionNom: 'Analyse', grilleId: grille.id, grilleNom: grille.nom,
                echelleId: 'ECH_291', dateEvaluation: '2026-11-10T14:00:00.000Z', statutRemise: 'evalue', statutIntegrite: 'recevable',
                criteres: grille.criteres.map((cr, k) => ({ critereId: cr.id, critereNom: cr.nom, niveauSelectionne: n[k], ponderation: cr.ponderation, retroaction: '' })).filter((x) => x.niveauSelectionne),
                noteFinale: note, niveauFinal: niveau, verrouillee: true, retroactionFinale: ''
            });
            // security-ok: jeu d'essai littéral d'un test, aucune source externe.
            await db.set(c('evaluationsSauvegardees'), [ev('EVAL_291_1', 0, A, 'PROD_291_1', ['M', 'M', 'D'], 77, 'M'), ev('EVAL_291_2', 1, A, 'PROD_291_1', ['M', 'D', 'D'], 72.5, 'D'),
                // La troisième, sur B ; avec `critereSaute`, elle ne porte pas « Langue ».
                ev('EVAL_291_3', 2, B, 'PROD_291_2', ['D', 'D', o.critereSaute ? '' : 'M'], 68, 'D')]);
        }, options || {});
    }
    const stock = (page) => page.evaluate(() => JSON.stringify([db.getSync(cle('evaluationsSauvegardees'), null), db.getSync(cle('productions'), null), db.getSync(cle('grillesTemplates'), null)]));
    const ouvrirGrilles = async (page) => {
        await page.evaluate(async () => {
            if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
            const o = document.getElementById('overlay-backup-reminder'); if (o) o.remove();
            await afficherBibliothequeGrilles();
        });
    };
    const FENETRE = '#overlay-comparer-doublons';

    test('l\'écran : Comparer deux à la fois, les différences marquées, Réunir seulement pour deux grilles identiques ; les refus n\'écrivent rien', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await semer(page);
        await ouvrirGrilles(page);
        const groupe = page.locator('.biblio-doublon-groupe', { hasText: 'Grille témoin' });
        await expect(groupe.getByRole('button', { name: 'Comparer' })).toHaveCount(3);
        await capture(page, 'bandeau-1180-clair');

        // A comparée : le menu offre B et C ; B d'abord, identique.
        await groupe.getByRole('button', { name: 'Comparer' }).first().click();
        const fenetre = page.locator(FENETRE);
        await expect(fenetre.locator('h3')).toHaveText('Comparer deux grilles');
        await expect(fenetre.locator('.comparer-menu option')).toHaveCount(2);
        await expect(fenetre.locator('.comparer-verdict')).toHaveText('Ces deux grilles sont identiques.');
        await expect(fenetre.locator('tr', { hasText: 'Modifié le' })).toContainText('2026-08-24');
        await expect(fenetre.locator('tr', { hasText: 'Modifié le' })).toContainText('2026-09-02');
        await expect(fenetre.locator('tr', { hasText: 'Modifié le' })).toContainText('Différent');
        await expect(fenetre.locator('tr', { hasText: 'Origine' })).toContainText('Inspiré de Grille témoin par Autrice Fictive');
        await expect(fenetre.locator('tr', { hasText: 'Où' })).toContainText('Dans ce trimestre');
        await expect(fenetre.getByRole('button', { name: 'Réunir' })).toBeVisible();
        await expect(fenetre.locator('.comparer-pareil summary')).toHaveText('Voir les 14 lignes pareilles');
        await capture(page, 'comparer-identiques-1180-clair');
        // La fenêtre est au-dessus de la bibliothèque : son bouton reçoit le clic.
        const boite = await fenetre.getByRole('button', { name: 'Fermer' }).boundingBox();
        expect(boite.height, 'bouton de 44 px au doigt').toBeGreaterThanOrEqual(44);

        // C : différente, les deux pondérations marquées, pas de « Réunir ».
        await fenetre.locator('.comparer-menu').selectOption({ index: 1 });
        await expect(fenetre.locator('.comparer-verdict')).toHaveText('Ces deux grilles sont différentes. Chaque évaluation reste sur la sienne.');
        await expect(fenetre.locator('tr.comparer-ligne--differente th')).toHaveText(['Modifié le', 'Critère 1 › Pondération', 'Critère 2 › Pondération']);
        await expect(fenetre.locator('tr.comparer-ligne--differente', { hasText: 'Critère 1 › Pondération' })).toContainText('Différent');
        await expect(fenetre.getByRole('button', { name: 'Réunir' })).toHaveCount(0);
        await capture(page, 'comparer-differentes-1180-clair');
        await page.keyboard.press('Escape');
        await expect(fenetre).toHaveCount(0);

        // REFUS 1 : l'autre grille est citée dans une clé que le plan ne connaît pas. Rien n'est écrit.
        const avant = await stock(page);
        await page.evaluate(async () => { await db.set('t291_reglageFutur291', { grille: 'GRILLE_291_B' }); });   // security-ok: jeu d'essai littéral d'un test
        expect(await page.evaluate(() => window.reunirGrilles('GRILLE_291_A', 'GRILLE_291_B'))).toBe(false);
        await expect(page.locator('.notification-erreur', { hasText: 'est citée ailleurs dans ce trimestre (reglageFutur291)' })).toBeVisible();
        expect(await stock(page)).toBe(avant);
        await page.evaluate(async () => { await db.remove('t291_reglageFutur291'); });

        // REFUS 2 : deux grilles différentes, demandées sans passer par l'écran.
        expect(await page.evaluate(() => window.reunirGrilles('GRILLE_291_A', 'GRILLE_291_C'))).toBe(false);
        // REFUS 3 : une évaluation ouverte avec une des deux grilles.
        await page.evaluate(() => { window.evaluationEnCours = { grilleId: 'GRILLE_291_B', criteres: {} }; });
        expect(await page.evaluate(() => window.reunirGrilles('GRILLE_291_A', 'GRILLE_291_B'))).toBe(false);
        await expect(page.locator('.notification-erreur', { hasText: 'Une évaluation est ouverte avec une de ces grilles.' })).toBeVisible();
        await page.evaluate(() => { window.evaluationEnCours = null; });
        expect(await stock(page)).toBe(avant);

        // Une échelle se compare, sans « Réunir ».
        // Les messages d'erreur restent jusqu'à leur « OK » : le banc les retire pour atteindre le bandeau.
        await page.evaluate(() => document.querySelectorAll('#notifications-pile > *').forEach((n) => n.remove()));
        await page.evaluate(async () => { fermerModalBibliothequeGrilles(); await afficherBibliothequeEchelles(); });
        await page.locator('.biblio-doublon-groupe', { hasText: 'Échelle témoin' }).getByRole('button', { name: 'Comparer' }).first().click();
        await expect(fenetre.locator('h3')).toHaveText('Comparer deux échelles');
        await expect(fenetre.locator('.comparer-verdict')).toHaveText('Ces deux échelles sont différentes.');
        await expect(fenetre.locator('tr.comparer-ligne--differente th')).toHaveText(['Niveau 3 › Valeur']);
        await expect(fenetre.getByRole('button', { name: 'Réunir' })).toHaveCount(0);
        await fenetre.getByRole('button', { name: 'Fermer' }).click();

        // Un trimestre clos : « Comparer » reste, « Réunir » ne s'offre pas, et le geste demandé quand même est refusé.
        await page.evaluate(async () => {
            window.estTrimestreArchive = () => true; document.body.classList.remove('mode-ecriture-temp');
            BibliothequeUI.fermerModal('modalBibliothequeEchelles');
            await afficherBibliothequeGrilles();
        });
        await page.locator('.biblio-doublon-groupe', { hasText: 'Grille témoin' }).getByRole('button', { name: 'Comparer' }).first().click();
        await expect(fenetre.locator('.comparer-verdict')).toHaveText('Ces deux grilles sont identiques.');
        await expect(fenetre.getByRole('button', { name: 'Réunir' })).toHaveCount(0);
        expect(await page.evaluate(() => window.reunirGrilles('GRILLE_291_A', 'GRILLE_291_B'))).toBe(false);
        expect(await stock(page)).toBe(avant);
        expect(erreurs).toEqual([]);
    });

    test('le calcul d\'une note changerait (critère sauté, copie née après l\'évaluation) : refus, rien n\'est écrit', async ({ page }) => {
        await ouvrir(page);
        await semer(page, { copieTardive: true, critereSaute: true });
        // Témoin : sur B (critère né après l'évaluation) le critère absent est « ajouté depuis », sur A il serait « sauté ».
        const calculs = await page.evaluate(() => {
            const g = db.getSync(cle('grillesTemplates'), []);
            const ev = db.getSync(cle('evaluationsSauvegardees'), [])[2];
            const surA = JSON.parse(JSON.stringify(ev));
            surA.grilleId = g[0].id;
            surA.criteres.forEach((c, i) => { c.critereId = g[0].criteres[i].id; });
            const echelle = window.resoudreEchelleEvaluation(ev.echelleId);
            return [window.noteDuCalculActuel(ev, g[1], echelle).calculable, window.noteDuCalculActuel(surA, g[0], echelle).calculable];
        });
        expect(calculs, 'calculable sur la copie, incomplète sur l\'original').toEqual([true, false]);
        const avant = await stock(page);
        expect(await page.evaluate(() => window.reunirGrilles('GRILLE_291_A', 'GRILLE_291_B'))).toBe(false);
        await expect(page.locator('.notification-erreur', { hasText: 'Le calcul de la note de 1 évaluation ne serait plus le même sur la grille gardée.' })).toBeVisible();
        expect(await stock(page)).toBe(avant);
    });

    test('réunir par l\'écran, puis l\'aller-retour par le codex', async ({ page, browser }) => {
        test.setTimeout(120000);
        const erreurs = await ouvrir(page);
        await semer(page);
        await ouvrirGrilles(page);
        const confirmation = await reunirParLEcran(page, 'Grille témoin');
        await expect(confirmation).toContainText('1 évaluation et 1 production passeront sur la grille #_291_A, celle qui porte le plus d\'évaluations.');
        // « Annuler » n'écrit rien.
        const avant = await stock(page);
        await confirmation.getByRole('button', { name: 'Annuler' }).click();
        expect(await stock(page)).toBe(avant);

        const confirmation2 = await reunirParLEcran(page, 'Grille témoin');
        await confirmation2.getByRole('button', { name: 'Réunir' }).click();
        await expect(page.locator('.notification-succes', { hasText: '1 évaluation et 1 production sont passées sur la grille gardée.' })).toBeVisible();
        const apres = await page.evaluate(() => ({
            evaluations: db.getSync(cle('evaluationsSauvegardees'), []), productions: db.getSync(cle('productions'), []), grilles: db.getSync(cle('grillesTemplates'), [])
        }));
        expect(apres.evaluations.map((e) => [e.id, e.grilleId, e.noteFinale, e.niveauFinal, e.verrouillee])).toEqual([
            ['EVAL_291_1', 'GRILLE_291_A', 77, 'M', true], ['EVAL_291_2', 'GRILLE_291_A', 72.5, 'D', true], ['EVAL_291_3', 'GRILLE_291_A', 68, 'D', true]]);
        expect(apres.evaluations[2].criteres.map((c) => [c.critereId, c.niveauSelectionne])).toEqual([
            ['CR_1756000000000_0_a', 'D'], ['CR_1756000000000_1_a', 'D'], ['CR_1756000000000_2_a', 'M']]);
        expect(apres.evaluations[2].journal.map((j) => [j.action, j.details.ancienneGrilleId, j.details.nouvelleGrilleId])).toEqual([['grille_reunie', 'GRILLE_291_B', 'GRILLE_291_A']]);
        expect(apres.productions.map((p) => p.grilleId)).toEqual(['GRILLE_291_A', 'GRILLE_291_A']);
        expect(apres.grilles.map((g) => g.id), 'l\'autre grille reste').toEqual(['GRILLE_291_A', 'GRILLE_291_B', 'GRILLE_291_C']);
        // Le bandeau est refait ; réunir de nouveau n'a plus rien à déplacer.
        await expect(page.locator('.biblio-doublon-groupe', { hasText: 'Grille témoin' })).toBeVisible();
        expect(await page.evaluate(() => window.reunirGrilles('GRILLE_291_A', 'GRILLE_291_B'))).toBe(true);
        await expect(page.locator('.notification-info', { hasText: 'Aucune évaluation ni production n\'emploie l\'autre grille.' })).toBeVisible();

        // L'aller-retour : le codex écrit ici, rouvert dans un espace neuf.
        const b64 = await page.evaluate(async () => {
            await db.flush();
            window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
            const codex = await Codex.generer({ nom: 'Codex du banc 291' });
            const o = new Uint8Array(await codex.blob.arrayBuffer());
            let binaire = '';
            for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
            return btoa(binaire);
        });
        const contexte = await browser.newContext();
        const page2 = await contexte.newPage();
        await ouvrir(page2);
        expect(await page2.evaluate(() => db.getSync('t291_evaluationsSauvegardees', null)), 'témoin : l\'espace neuf est vide').toBeNull();
        const revenu = await page2.evaluate(async (b64) => {
            const octets = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
            await Codex.charger(new File([octets], 'codex-291.zip', { type: 'application/zip' }));
            return { evaluations: db.getSync('t291_evaluationsSauvegardees', null), productions: db.getSync('t291_productions', null), grilles: db.getSync('t291_grillesTemplates', null) };
        }, b64);
        expect(revenu).toEqual(apres);
        await contexte.close();
        expect(erreurs).toEqual([]);
    });
});
