import { test, expect } from '@playwright/test';
import path from 'node:path';
import { indexHtml, enDemo } from './harness/deux-temps-de-banc.js';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';
import { ecouterDialoguesEtQuestions } from './harness/questions-de-l-application.js';

// =======================================================================
// #1259 (ÉTAPES 3 ET 4) ET #1261, LOT B DE LA 1.287 : LES ÉCRANS ET LE BILAN, DANS L'APPLICATION RÉELLE
// =======================================================================
// Consigne : plans de travail/CONSIGNE-2026-12-22-reperer-et-accompagner.md, lot B. Les règles sont en Vitest
// (`tests/unit/grille-objectifs-1259.test.js`, `tests/unit/bilan-intervention-1261.test.js`) ; ce banc joue la démo, où
// « Rigueur » et « Plausibilité » évaluent l'objectif « Mettre en œuvre une posture analytique » (lot A).
//   A. la grille : le pli « Évalue l'objectif », coché là où le lien existe ; cocher et décocher écrivent le lien ;
//   B. la fiche d'intervention : l'objectif se cible à la place de ses critères ; l'« avant » fige A, C, l'objectif et
//      le groupe (sans aucun DA) ;
//   C. le bilan : l'objectif, l'assiduité, la complétion, l'écart avec le groupe ; à 820 px la page ne défile pas de côté ;
//   D. une intervention d'avant ce lot : le tiret et la phrase, rien de complété après coup ;
//   E. le profil : la ligne de l'objectif nomme les critères qui le nourrissent.
// Jugé sous Chromium et WebKit Linux dans le conteneur ; Safari et l'iPad restent dus au Mac.
// DEUX RÉGRESSIONS TROUVÉES PAR CE BANC (23 déc. 2026), que l'essai A tient : le pli n'offrait aucune carte dans
// l'application (une fonction de la fermeture de planification-carte.js, injoignable), et la case n'écrivait rien (les
// portes d'écriture de grilles.js n'étaient pas sorties de sa fermeture).

const OBJECTIF = 'Mettre en œuvre une posture analytique';
const CLE = 'OBJ:carte:carte_1:planif-noeud_2';
const CAPTURES = process.env.CAPTURES_LOT_B || '';
const propre = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
const repos = (page) => attendreRepos(page);
async function capture(page, nom, selecteur) {
    if (!CAPTURES) return;
    await page.evaluate((s) => { const el = document.querySelector(s); if (el) el.scrollIntoView({ block: 'center' }); }, selecteur);
    await page.screenshot({ path: path.join(CAPTURES, nom + '-' + test.info().project.name + '.png') });
}

// Un contexte Playwright neuf par essai : l'espace est vide. `attendreRepos` remplace toute pause fixe (son harnais ne
// tient pas avec l'horloge figée de `ouvrirEspaceVide`, d'où cette ouverture propre au banc).
async function ouvrirDemo(page, largeur = 820) {
    await ecouterDialoguesEtQuestions(page, (d) => d.accept().catch(() => {}));
    await suivreLesReactions(page);
    await page.setViewportSize({ width: largeur, height: 1100 });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async () => { definirPreference('modeClair', false); document.body.classList.remove('mode-clair'); await window.activerModeDemo(); });
    await expect.poll(() => enDemo(page)).toBe(true);
    await attendreRepos(page);
}

/** Une intervention fictive du cours de la démo, pour DEMO019 et une autre personne ; la fiche est ouverte. */
async function ouvrirIntervention(page, plus) {
    await page.evaluate((plus) => {
        const autre = obtenirEtudiantsCoursActif().map((e) => e.da).find((d) => d !== 'DEMO019');
        db.setSync(cle('interventions'), [Object.assign({ id: 'INT-LOT-B', titre: 'Atelier fictif du banc', date: window.dateLocaleYMD(), heure: '', duree: 1,
            type: 'groupe', niveauRai: 2, contexte: 'hors-classe', description: '', etudiants: ['DEMO019', autre], analyse: null, observations: '',
            notesIndividuelles: {}, criteresCibles: [], objectifVise: '', bilan: null, statut: 'en-cours', groupeCoursId: obtenirIdContexteActif() }, plus || {})]);
        naviguerVers('suivi', 'interventions');
    }, plus || null);
    await repos(page);
    await page.evaluate(() => window.ouvrirIntervention('INT-LOT-B'));
    await repos(page);
}
const intervention = (page) => page.evaluate(() => JSON.parse(JSON.stringify(db.getSync(cle('interventions'), [])[0])));
const lignesDuBilan = (page) => page.evaluate(() => [...document.querySelectorAll('table.bilan-intervention tbody tr')]
    .map((tr) => [...tr.children].map((c) => c.innerText.replace(/\s+/g, ' ').trim())));

test.describe('1.287 lot B · les écrans et le bilan', () => {
    test('A · la grille : « Évalue l\'objectif » montre le lien, et le geste l\'écrit', async ({ page }) => {
        await ouvrirDemo(page);
        // Les grilles de la démo sont en lecture seule (matériel fourni) : le geste se joue sur une copie, qui garde les liens
        // (#1298, lot A) ; la grille d'origine montre ses cases, désactivées.
        const grilleId = await page.evaluate(async () => {
            const avant = await db.get(cle('grillesTemplates')) || [];
            const source = avant.find((x) => (x.criteres || []).some((c) => (c.objectifs || []).length));
            window.prompt = (q, d) => d || 'Grille fictive du banc';
            // #678 (lot A de la 1.301) : grilles.js demande le nom par la fenêtre de saisie de l'application ;
            // le faux `prompt` du banc y répond aussi.
            window.uiDialogues.demanderSaisie = async (o) => window.prompt(o.message, o.valeurInitiale);
            await window.dupliquerGrille(source.id);
            const copie = (await db.get(cle('grillesTemplates')) || []).find((g) => !avant.some((x) => x.id === g.id));
            naviguerVers('conception', 'grille-criteres'); await chargerGrillePourModif(copie.id);
            return copie.id;
        });
        await repos(page);
        const plis = page.locator('#listeCriteres details.go-objectifs');
        await expect(plis).toHaveCount(5);
        const lu = await plis.evaluateAll((ds) => ds.map((d) => ({
            resume: d.querySelector('.go-resume').textContent, cases: d.querySelectorAll('input[type="checkbox"]').length,
            cochees: [...d.querySelectorAll('input:checked')].map((i) => i.dataset.texte), ouvert: d.open })));
        expect(lu.map((p) => p.resume)).toEqual(['aucun pour l’instant', OBJECTIF, OBJECTIF, 'aucun pour l’instant', 'aucun pour l’instant']);
        expect(lu[1].cochees).toEqual([OBJECTIF]);
        expect(lu[0].cochees).toEqual([]);
        expect(lu.every((p) => p.cases > 0), 'la carte du cours est offerte sous chaque critère').toBe(true);
        expect(lu.every((p) => !p.ouvert), 'les plis sont fermés tant qu\'on n\'y touche pas').toBe(true);
        await expect(plis.nth(1)).toContainText('Carte « Écriture et littérature (démo) »');
        await plis.nth(1).evaluate((d) => { d.open = true; });
        await capture(page, 'grille-pli-evalue-l-objectif', '#listeCriteres details.go-objectifs[open]');

        // Relier « Structure » (le premier critère) au même objectif : l'écriture va en base. La question du premier lien
        // ne se pose pas ici (la copie a déjà des liens et aucune production).
        const critereEnBase = (i) => page.evaluate(async ({ grilleId, i }) => {
            const g = (await db.get(cle('grillesTemplates')) || []).find((x) => x.id === grilleId);
            return JSON.parse(JSON.stringify(g.criteres[i].objectifs || []));
        }, { grilleId, i });
        await plis.nth(0).evaluate((d) => { d.open = true; });
        await plis.nth(0).locator(`input[data-b="planif-noeud_2"]`).check();
        await repos(page);
        expect(await critereEnBase(0)).toEqual([{ source: 'carte', carteId: 'carte_1', noeudId: 'planif-noeud_2', texte: OBJECTIF }]);
        await expect(page.locator('#listeCriteres details.go-objectifs').nth(0).locator('.go-resume')).toHaveText(OBJECTIF);
        await expect(page.locator('#listeCriteres details.go-objectifs').nth(0), 'le pli touché reste ouvert après le redessin').toHaveAttribute('open', '');
        // Décocher : le lien part.
        await page.locator('#listeCriteres details.go-objectifs').nth(0).locator(`input[data-b="planif-noeud_2"]`).uncheck();
        await repos(page);
        expect(await critereEnBase(0)).toEqual([]);
        await expect(page.locator('#listeCriteres details.go-objectifs').nth(0).locator('.go-resume')).toHaveText('aucun pour l’instant');
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'aucun défilement de côté à 820 px').toBe(true);
    });

    test('A bis · le premier lien d\'une grille déjà évaluée pose la question ; refuser n\'écrit rien', async ({ page }) => {
        await ouvrirDemo(page);
        // Une grille de la démo qui porte des productions évaluées, rendue modifiable et SANS aucun lien (un codex d'avant).
        const grilleId = await page.evaluate(async () => {
            const evals = db.getSync(cle('evaluationsSauvegardees'), []) || [];
            const prods = db.getSync(cle('productions'), []) || [];
            const grilles = await db.get(cle('grillesTemplates')) || [];
            const g = grilles.find((x) => evals.some((e) => (e.grilleId || (prods.find((p) => p.id === e.productionId) || {}).grilleId) === x.id));
            g.isDemo = false; g.auteur = 'Banc lot B'; g.auteurOriginal = 'Banc lot B'; delete g.metadata_cc;
            g.criteres.forEach((c) => { delete c.objectifs; });
            await db.set(cle('grillesTemplates'), grilles);   // security-ok: banc, la collection lue dans l'essai
            naviguerVers('conception', 'grille-criteres'); await chargerGrillePourModif(g.id);
            return g.id;
        });
        await repos(page);
        const liens = () => page.evaluate(async (id) => ((await db.get(cle('grillesTemplates')) || []).find((x) => x.id === id).criteres[0].objectifs || []).length, grilleId);
        const premiereCase = () => page.locator('#listeCriteres details.go-objectifs').nth(0).locator('input[data-b="planif-noeud_2"]');
        await expect(premiereCase()).toBeEnabled();

        await page.evaluate(() => { window.__questions = []; window.confirm = (m) => { window.__questions.push(m); return false; }; });
        await page.locator('#listeCriteres details.go-objectifs').nth(0).evaluate((d) => { d.open = true; });
        await premiereCase().click();
        await repos(page);
        const questions = await page.evaluate(() => window.__questions);
        expect(questions).toHaveLength(1);
        expect(questions[0]).toBe(await page.evaluate(() => window.GrilleObjectifs.MOTS.premierLien));
        expect(await liens(), 'refuser n\'écrit rien').toBe(0);
        await expect(premiereCase()).not.toBeChecked();

        await page.evaluate(() => { window.confirm = (m) => { window.__questions.push(m); return true; }; });
        await premiereCase().click();
        await repos(page);
        expect(await liens()).toBe(1);
        // Le deuxième lien de la même grille ne repose pas la question.
        await page.locator('#listeCriteres details.go-objectifs').nth(1).evaluate((d) => { d.open = true; });
        await page.locator('#listeCriteres details.go-objectifs').nth(1).locator('input[data-b="planif-noeud_2"]').click();
        await repos(page);
        expect(await page.evaluate(() => window.__questions.length)).toBe(2);
    });

    test('A ter · un devis rangé : la proposition d\'après le devis, et le lien pose les identifiants dans la réserve', async ({ page }) => {
        await ouvrirDemo(page);
        const grilleId = await page.evaluate(async () => {
            const L = window.devisLecture;
            const cleReserve = L.CLE_RESERVE_DEMO;
            const reserve = L.ranger(L.reserveSure(db.getSync(cleReserve, [])), L.pourReserve({ numero: '9ZZ9', enonce: 'Énoncé fictif du banc', contexte: [],
                elements: [{ texte: 'Organiser un texte fictif', criteres: ['Structure cohérente du texte'] }, { texte: 'Réviser un texte fictif', criteres: ['Respect du code'] }],
                activites: {} }), { idNeuf: 'DEVIS-BANC', maintenant: '2026-12-23T00:00:00.000Z' });
            db.setSync(cleReserve, reserve);   // security-ok: banc, réserve de la démo
            const avant = await db.get(cle('grillesTemplates')) || [];
            const source = avant.find((x) => (x.criteres || []).some((c) => (c.objectifs || []).length));
            window.prompt = (q, d) => d || 'Grille fictive du banc';
            // #678 (lot A de la 1.301) : grilles.js demande le nom par la fenêtre de saisie de l'application ;
            // le faux `prompt` du banc y répond aussi.
            window.uiDialogues.demanderSaisie = async (o) => window.prompt(o.message, o.valeurInitiale);
            await window.dupliquerGrille(source.id);
            const copie = (await db.get(cle('grillesTemplates')) || []).find((g) => !avant.some((x) => x.id === g.id));
            naviguerVers('conception', 'grille-criteres'); await chargerGrillePourModif(copie.id);
            return copie.id;
        });
        await repos(page);
        const pli = () => page.locator('#listeCriteres details.go-objectifs').nth(0);   // « Structure »
        await expect(pli()).toContainText('Proposés d’après ton devis');
        await expect(pli()).toContainText('Devis 9ZZ9');
        const proposes = await pli().evaluate((d) => [...d.querySelectorAll('input[data-source="devis"]')].map((i) => [i.dataset.texte, i.checked]));
        // « Structure » ressemble à « Structure cohérente du texte » : l'élément paraît en tête ET dans son devis, jamais coché d'avance.
        expect(proposes.filter((x) => x[0] === 'Organiser un texte fictif').length).toBe(2);
        expect(proposes.every((x) => x[1] === false)).toBe(true);
        await pli().evaluate((d) => { d.open = true; });
        await pli().locator('input[data-source="devis"][data-texte="Organiser un texte fictif"]').first().click();
        await repos(page);
        const lu = await page.evaluate(async (id) => {
            const L = window.devisLecture;
            const c = (await db.get(cle('grillesTemplates')) || []).find((x) => x.id === id).criteres[0];
            const devis = L.reserveSure(db.getSync(L.CLE_RESERVE_DEMO, [])).find((d) => d.code === '9ZZ9');
            return { liens: c.objectifs || [], ids: (devis.elements || []).map((e) => e.id || null), suivis: window.correspondanceObjectifsDesCriteres() ? 1 : 0 };
        }, grilleId);
        expect(lu.liens).toHaveLength(1);
        expect(lu.liens[0]).toMatchObject({ source: 'devis', codeDevis: '9ZZ9', texte: 'Organiser un texte fictif' });
        expect(lu.ids.every((id) => typeof id === 'string' && id.length > 0), 'la réserve porte maintenant les identifiants').toBe(true);
        expect(lu.ids).toContain(lu.liens[0].elementId);
        await expect(pli().locator('.go-resume')).toHaveText('Organiser un texte fictif');
        await expect(pli().locator('[data-go-rompu]')).toHaveCount(0);
        await capture(page, 'grille-proposes-d-apres-le-devis', '#listeCriteres details.go-objectifs[open]');

        // Un lien venu d'ailleurs (grille reçue : identifiant inconnu d'ici, même libellé) se retrouve par son libellé
        // (correction du lot A) : sa case est cochée, et la décocher retire CE lien, sans en ajouter un second.
        await page.evaluate(async (id) => {
            const grilles = await db.get(cle('grillesTemplates')) || [];
            const c = grilles.find((x) => x.id === id).criteres[0];
            c.objectifs = [{ source: 'devis', codeDevis: '9ZZ9', elementId: 'EL_VENU_D_AILLEURS', texte: 'Réviser un texte fictif' }];
            await db.set(cle('grillesTemplates'), grilles);   // security-ok: banc, la collection lue dans l'essai
            await chargerGrillePourModif(id);
        }, grilleId);
        await repos(page);
        const caseRetrouvee = () => pli().locator('input[data-source="devis"][data-texte="Réviser un texte fictif"]').first();
        await expect(caseRetrouvee()).toBeChecked();
        await expect(pli().locator('[data-go-rompu]')).toHaveCount(0);
        await pli().evaluate((d) => { d.open = true; });
        await caseRetrouvee().click();
        await repos(page);
        expect(await page.evaluate(async (id) => ((await db.get(cle('grillesTemplates')) || []).find((x) => x.id === id).criteres[0].objectifs || []).length, grilleId)).toBe(0);
    });

    test('B · la fiche d\'intervention : l\'objectif se cible, l\'« avant » fige A, C, l\'objectif et le groupe', async ({ page }) => {
        await ouvrirDemo(page);
        await ouvrirIntervention(page);
        const cases = await page.evaluate(() => ({
            objectifs: [...document.querySelectorAll('.objectif-cible-cb')].map((c) => [c.value, c.dataset.libelle, c.dataset.criteres, c.checked]),
            criteres: [...document.querySelectorAll('.critere-cible-cb')].map((c) => c.value),
            titre: document.querySelector('.objectif-cible-cb').closest('.carte').querySelector('h4').textContent.trim()
        }));
        expect(cases.objectifs).toEqual([[CLE, OBJECTIF, 'Rigueur|Plausibilité', false]]);
        expect(cases.criteres).toEqual(['Structure', 'Nuance', 'Français écrit']);
        expect(cases.titre).toBe('Critères et objectifs ciblés');
        await expect(page.locator('.cible-objectif-criteres')).toHaveText('Critères : Rigueur, Plausibilité');
        await capture(page, 'fiche-criteres-et-objectifs-cibles', '.objectif-cible-cb');

        await page.locator('.objectif-cible-cb').check();
        await repos(page);
        const i = await intervention(page);
        expect(i.objectifsCibles).toEqual([{ cle: CLE, libelle: OBJECTIF }]);
        expect(i.criteresCibles).toEqual([]);
        expect(Object.keys(i.snapshotAvant).sort()).toEqual([...i.etudiants].sort());
        i.etudiants.forEach((da) => {
            const a = i.snapshotAvant[da];
            expect(Object.keys(a).sort()).toEqual(['A', 'C', 'P', 'criteres', 'objectifs']);
            expect(typeof a.objectifs[CLE]).toBe('number');
        });
        // Le groupe : un agrégat, les deux personnes de l'intervention exclues, aucun DA nulle part.
        const attendu = await page.evaluate(() => obtenirEtudiantsCoursActif().length - 2);
        expect(i.avantGroupe.n).toBe(attendu);
        expect(Object.keys(i.avantGroupe).sort()).toEqual(['A', 'C', 'criteres', 'n', 'objectifs']);
        expect(JSON.stringify(i.avantGroupe)).not.toMatch(/DEMO\d/);
        expect(i.avantGroupe.objectifs[CLE].n).toBeGreaterThan(0);
    });

    test('C · le bilan : l\'objectif, l\'assiduité, la complétion et l\'écart avec le groupe, sans défilement de page', async ({ page }) => {
        await ouvrirDemo(page);
        await ouvrirIntervention(page);
        await page.locator('.objectif-cible-cb').check();
        await repos(page);
        // L'« avant » est figé ; on le recule à la main (le banc ne peut pas attendre des semaines) : l'objectif à 0,40
        // pour les deux, l'assiduité à 50, et une personne sans complétion connue (`null`, pas 0).
        await page.evaluate((CLE) => {
            const l = db.getSync(cle('interventions'), []);
            const i = l[0];
            i.etudiants.forEach((da, n) => { i.snapshotAvant[da].objectifs[CLE] = 0.4; i.snapshotAvant[da].A = 50; if (n === 1) i.snapshotAvant[da].C = null; });
            i.statut = 'completee';
            db.setSync(cle('interventions'), l);
            window.ouvrirIntervention('INT-LOT-B');
        }, CLE);
        await repos(page);
        const entetes = await page.evaluate(() => [...document.querySelectorAll('table.bilan-intervention thead th')].map((th) => th.textContent.trim()));
        expect(entetes).toEqual(['Critère ou objectif', 'Avant', 'Après', 'Évolution', 'Écart avec le groupe, avant', 'Écart avec le groupe, après']);
        const lignes = await lignesDuBilan(page);
        expect(lignes.map((l) => propre(l[0]).replace(/ \d sur \d$/, ''))).toEqual([OBJECTIF, 'Assiduité', 'Complétion']);
        expect(propre(lignes[0][1])).toMatch(/40 %$/);
        expect(propre(lignes[0][3])).toMatch(/^\+\d+ pts ↗$/);
        expect(propre(lignes[0][4])).toMatch(/^−\d+ pts groupe : \d+ % \(\d+\)$/);
        expect(propre(lignes[1][1])).toBe('50 %');
        expect(propre(lignes[1][3])).toMatch(/^\+\d+ pts ↗$/);
        // La complétion ne compare que la personne qui a les deux temps, et le dit.
        expect(propre(lignes[2][0])).toBe('Complétion 1 sur 2');
        const carte = propre(await page.locator('table.bilan-intervention').evaluate((t) => t.closest('.carte').innerText));
        expect(carte).toContain('Le groupe : les autres étudiant·es du groupe-cours, sans les personnes de l’intervention.');
        expect(carte).toContain('Une remontée n’est qu’un signe : qui part du plus bas remonte souvent un peu, même sans intervention.');
        await expect(page.locator('[data-bilan-stock]')).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'la page ne défile pas de côté à 820 px').toBe(true);
        await capture(page, 'bilan-sombre', 'table.bilan-intervention');
        await page.evaluate(() => { definirPreference('modeClair', true); document.body.classList.add('mode-clair'); });
        await capture(page, 'bilan-clair', 'table.bilan-intervention');
    });

    test('D · une intervention d\'avant ce lot : un tiret et la phrase, rien de complété après coup', async ({ page }) => {
        await ouvrirDemo(page);
        const stock = { DEMO019: { P: 60, criteres: { structure: 0.5 } } };
        await ouvrirIntervention(page, { statut: 'completee', criteresCibles: ['Structure'], etudiants: ['DEMO019'], snapshotAvant: stock });
        const lignes = await lignesDuBilan(page);
        expect(lignes.map((l) => propre(l[0]))).toEqual(['Structure', 'Assiduité', 'Complétion']);
        expect(propre(lignes[0][1])).toMatch(/50 %$/);
        expect(propre(lignes[1][1]), 'l\'assiduité d\'avant n\'a pas été gardée').toBe('—');
        expect(propre(lignes[1][3])).toBe('—');
        expect(propre(lignes[0][4]), 'le groupe d\'avant non plus').toBe('—');
        expect(propre(lignes[1][2])).toMatch(/^\d+ %$/);
        await expect(page.locator('[data-bilan-stock]')).toHaveText('Cette intervention a commencé avant que Luciole garde ces données.');
        await capture(page, 'bilan-stock', 'table.bilan-intervention');
        // Rouvrir, toucher un champ : l'« avant » d'origine ne bouge pas.
        await page.locator('#observationsIntervention').fill('Note fictive du banc.');
        await page.locator('#observationsIntervention').dispatchEvent('change');
        await repos(page);
        const i = await intervention(page);
        expect(i.snapshotAvant).toEqual(stock);
        expect(i.avantGroupe).toBeUndefined();
    });

    test('E · le profil : la ligne de l\'objectif nomme les critères qui le nourrissent', async ({ page }) => {
        await ouvrirDemo(page, 1180);
        await page.evaluate(() => { naviguerVers('suivi', 'profil'); afficherProfilComplet('DEMO019'); });
        await repos(page);
        await page.evaluate(() => changerSectionProfil('performance'));
        await repos(page);
        await page.evaluate(() => changerOngletDeveloppement('forces-defis', 'DEMO019'));
        await repos(page);
        const lu = await page.evaluate(() => [...document.querySelectorAll('.os-nourris')].map((ul) => ({
            criteres: [...ul.querySelectorAll('li')].map((li) => li.textContent.replace(/\s+/g, ' ').trim()),
            ligne: (ul.closest('tr, .carte, div') || ul.parentElement).textContent.replace(/\s+/g, ' ').trim().slice(0, 160) })));
        expect(lu.length, 'au moins une liste des critères nourris dans le profil').toBeGreaterThan(0);
        expect(lu.some((l) => l.criteres.some((c) => /^Rigueur/.test(c)) && l.criteres.some((c) => /^Plausibilité/.test(c)))).toBe(true);
        expect(lu.some((l) => l.ligne.indexOf(OBJECTIF) !== -1)).toBe(true);
        await capture(page, 'profil-objectif-et-criteres', '.os-nourris');
    });
});
