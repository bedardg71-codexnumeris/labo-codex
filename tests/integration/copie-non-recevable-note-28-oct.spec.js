import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// 28 oct. 2026 — UNE COPIE NON RECEVABLE VAUT CE QUE LA RÈGLE DIT, DANS LE CALCUL (sommative, de bout en bout).
// Consigne `plans de travail/CONSIGNE-LOT-2026-10-28-copie-non-recevable-note.md`, § 3. Le scénario de la mesure
// du lot 2c (`DEMANDE-RELECTURE-2026-10-28-aide-lot-2c-retouche.md`, § 2) : une copie évaluée E et M sur deux critères
// à 50 % (87,5), ouverte par « Modifier », passée à « Non recevable (Plagiat) », puis verrouillée.
//   · l'écran : les critères gardent E et M (le bloc qui visait des menus introuvables est retiré) ; l'avis s'affiche ;
//   · la base : la copie garde 87,5, verrouillée, « plagiat » ;
//   · le calcul : P = (0 × 40 + 95 × 60) / 100 = 57 (avant le correctif : (87,5 × 40 + 95 × 60) / 100 = 92) ;
//   · ce que voient l'enseignant et l'élève (la Liste, le PDF) est MESURÉ et journalisé, pas changé (§ 2.4).
//   ↻ RETOUCHE (verdict du 28 oct., décision 1 de Grégoire, 6 h 46) : sur le formulaire et le PDF, la note et les niveaux
//     cèdent leur place à « Non recevable (Plagiat) » ; la rétroaction écrite reste ; la base n'est pas touchée.
//   ↻ SECONDE RETOUCHE (relecture de Cowork, 28 oct., 7 h 17) : les menus des critères se masquent aussi (masqués, pas
//     vidés : retirer le statut rend E et M) ; la colonne du niveau de la Liste dit « -- ».
//   ↻ TROISIÈME RETOUCHE (7 h 33) : la colonne « Statut » dit « -- » au lieu de « 0 » ; une reprise naît « Recevable » (test 2).
// Noms fictifs.

const T = 't1028';

const MONTER = `({ T }) => {
    const coursId = 'cours-1028';
    const niveaux = [{ code: 'I', nom: 'Incomplet', min: 0, max: 59, valeurCalcul: 40 }, { code: 'D', nom: 'en Développement', min: 60, max: 74, valeurCalcul: 60 },
        { code: 'M', nom: 'Maîtrisé', min: 75, max: 89, valeurCalcul: 80 }, { code: 'E', nom: 'Étendu', min: 90, max: 100, valeurCalcul: 95 }];
    // security-ok: fixtures littérales du banc, aucune source externe.
    window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre témoin', annee: 2026, session: 'A', actif: true }]);
    window.db.setSync('cours', [{ id: coursId, codeCours: 'FIC102', titre: 'Cours fictif' }]);
    window.db.setSync(T + '_groupesCours', [{ id: 'GC1028', trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'sommative', actif: true }]);
    // ↻ 28 nov. 2026 (sans déclaration, pas de jetons) : la pratique codée, sans entrée de bibliothèque, n'offre plus de jetons ;
    // les essais qui accordent une reprise s'appuient sur l'ancien réglage explicite du trimestre, une déclaration qui vaut toujours.
    if (!window.db.getSync(T + '_modalitesEvaluation', null)) window.db.setSync(T + '_modalitesEvaluation', { configurationJetons: { jetonsActif: true, nombreParEleve: 2, dureeDelaiJours: 2, gestionOriginale: 'archiver', repriseCibleeActif: true } });   // security-ok: fixture littérale du banc
    window.db.setSync(T + '_groupeEtudiants', [{ da: '1028001', nom: 'Fictif', prenom: 'Élève', groupe: '01', coursId, groupeCoursId: 'GC1028' }]);   // security-ok: fixture littérale du banc
    window.db.setSync(T + '_productions', [   // security-ok: fixture littérale du banc
        { id: 'P1', titre: 'Dissertation fictive', type: 'travail', ponderation: 40, grilleId: 'G1028', echelleId: 'E1028', groupeCoursId: 'GC1028' },
        { id: 'P2', titre: 'Examen fictif', type: 'examen', ponderation: 60, grilleId: 'G1028', echelleId: 'E1028', groupeCoursId: 'GC1028' }]);
    window.db.setSync(T + '_grillesTemplates', [{ id: 'G1028', nom: 'Grille témoin', criteres: [{ id: 'c1', nom: 'Analyse', ponderation: 50 }, { id: 'c2', nom: 'Structure', ponderation: 50 }] }]);   // security-ok: fixture littérale du banc
    window.db.setSync(T + '_echellesTemplates', [{ id: 'E1028', nom: 'IDME', niveaux }]);   // security-ok: fixture littérale du banc
    const copie = (id, productionId, n1, n2, note, verrouillee) => ({
        id, etudiantDA: '1028001', productionId, groupeCoursId: 'GC1028', grilleId: 'G1028', echelleId: 'E1028',
        statutRemise: 'evalue', statutIntegrite: 'recevable', dateEvaluation: '2026-10-20T08:00:00.000Z', noteFinale: note, niveauFinal: 'M', verrouillee,
        ponderationCouverte: 100,
        criteres: [{ critereId: 'c1', critereNom: 'Analyse', niveauSelectionne: n1, ponderation: 50, retroaction: '' },
                   { critereId: 'c2', critereNom: 'Structure', niveauSelectionne: n2, ponderation: 50, retroaction: '' }],
        retroactionFinale: 'Rétroaction fictive.' });
    window.db.setSync(T + '_evaluationsSauvegardees', [copie('EV1', 'P1', 'E', 'M', 87.5, false), copie('EV2', 'P2', 'E', 'E', 95, true)]);   // security-ok: fixture littérale du banc
    window.trimestreActif = T;
    window.db.setSync('trimestreActif', T);
    window.db.setSync('infoCours', { id: coursId, codeCours: 'FIC102', groupe: '01', _groupeCoursId: 'GC1028' });   // security-ok: fixture littérale du banc
    window.db.setSync('groupeCoursActif', { id: 'GC1028', trimestreId: T });
    window._pdf1028 = [];
    window._feedback1028 = [];
    window._html1028 = [];
    const rendre = window.syntheseRetroactionRendu.rendreSyntheseHTML;
    window.syntheseRetroactionRendu.rendreSyntheseHTML = function () {
        const html = rendre.apply(this, arguments);
        const d = document.createElement('div');
        d.innerHTML = html;   // security-ok: HTML produit par le module de rendu, lu en texte par le banc
        window._html1028.push(d.textContent.replace(/\s+/g, ' '));
        return html;
    };
    window.jspdf.jsPDF.API.save = function (nom) { window._pdf1028.push(nom); return this; };
    // Fiche 7 du lot « Évaluation » (27 nov. 2026) : le PDF d'une rétroaction s'ouvre dans un nouvel onglet. Ce banc
    // juge le CONTENU du PDF : l'onglet est refusé ici, le PDF passe par le téléchargement observé ci-dessus. L'onglet
    // est jugé par evaluation-lot-2026-11-27.spec.js.
    window.open = () => null;
    const construire = window.syntheseRetroactionData.construireFeedback;
    window.syntheseRetroactionData.construireFeedback = function (evaluation) {
        const f = construire.apply(this, arguments);
        window._feedback1028.push({ noteFinale: evaluation.noteFinale, niveauFinal: evaluation.niveauFinal, statutIntegrite: evaluation.statutIntegrite });
        return f;
    };
}`;

const copieEnBase = (page) => page.evaluate((t) => (window.db.getSync(t + '_evaluationsSauvegardees', []) || []).find(e => e.id === 'EV1'), T);

async function attendreRepos(page) {
    await page.waitForFunction(() => window.evaluationEnCours && window.evaluationEnCours.idModification === 'EV1', null, { timeout: 15000 });
    await page.waitForTimeout(3500);
    await page.waitForFunction(() => !window._timerAutoSave && !window._modifierEvaluationEnCours && window._autoSaveSuspendu !== true, null, { timeout: 10000 });
}

test('sommative · « Non recevable (Plagiat) » puis verrouillée : les critères gardent E et M, la copie garde 87,5, P vaut 57', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('dialog', (d) => { erreurs.push('DIALOGUE : ' + d.message()); d.dismiss().catch(() => {}); });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && typeof window.modifierEvaluation === 'function'
        && window.syntheseRetroactionData && window.travauxExportPDF && window.jspdf && typeof window.calculerEtStockerIndicesCP === 'function', null, { timeout: 20000 });
    await page.evaluate('(' + MONTER + ')(' + JSON.stringify({ T }) + ')');

    await page.evaluate(() => { window.afficherSection('evaluations'); window.modifierEvaluation('EV1'); });
    await attendreRepos(page);
    expect(await page.evaluate(() => window.noteCalculeeCourante), 'la copie se calcule à 87,5').toBe(87.5);

    // « Intégrité académique » → « Non recevable (Plagiat) », par le geste de l'écran.
    await page.evaluate(() => {
        const s = document.getElementById('statutIntegrite');
        s.value = 'plagiat';
        s.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(2500);
    const apresStatut = await page.evaluate(() => {
        const menu = (id) => { const el = document.getElementById('eval_' + id); return el ? { valeur: el.value, desactive: el.disabled } : null; };
        const avis = document.getElementById('message-non-recevable');
        return { c1: menu('c1'), c2: menu('c2'), avis: avis ? avis.textContent.replace(/\s+/g, ' ').trim() : null, courante: window.noteCalculeeCourante };
    });
    // eslint-disable-next-line no-console
    console.log('1028 · après « Plagiat » :', JSON.stringify(apresStatut));
    expect([apresStatut.c1, apresStatut.c2], 'les critères gardent l’évaluation, allumés').toEqual([{ valeur: 'E', desactive: false }, { valeur: 'M', desactive: false }]);
    expect(apresStatut.avis).toContain('Travail non recevable');
    expect(apresStatut.courante).toBe(87.5);

    // Seconde retouche — aucun niveau de critère visible ; retirer le statut rend E et M, puis on le repose.
    const menusVus = () => page.evaluate(() => ['c1', 'c2'].map(id => {
        const el = document.getElementById('eval_' + id);
        return el && el.offsetParent !== null && getComputedStyle(el).display !== 'none' ? el.value : null;
    }));
    expect(await menusVus(), 'statut posé : aucun menu de critère visible').toEqual([null, null]);
    const panneauVu = await page.evaluate(() => document.getElementById('travaux-eval-droite').innerText.replace(/\s+/g, ' '));
    // eslint-disable-next-line no-console
    console.log('1028 · le panneau, « Plagiat » :', panneauVu.slice(0, 1200));
    const poser = (statut) => page.evaluate((v) => {
        const s = document.getElementById('statutIntegrite');
        s.value = v;
        s.dispatchEvent(new Event('change', { bubbles: true }));
    }, statut);
    await poser('recevable');
    await page.waitForTimeout(1500);
    expect(await menusVus(), 'statut retiré : E et M reviennent').toEqual(['E', 'M']);
    await poser('plagiat');
    await page.waitForTimeout(2500);
    expect(await menusVus()).toEqual([null, null]);

    // Verrouiller.
    await page.evaluate(() => window.basculerVerrouillageEvaluationCourante());
    await page.waitForTimeout(2500);
    const base = await copieEnBase(page);
    expect({ statut: base.statutIntegrite, verrouillee: base.verrouillee, note: base.noteFinale }, 'la base garde la note calculée').toEqual({ statut: 'plagiat', verrouillee: true, note: 87.5 });

    // Le calcul : la règle se lit au statut.
    const calcul = await page.evaluate(() => {
        window.calculerEtStockerIndicesCP();
        const indices = window.db.getSync(cle('indicesCP'), {}) || {};
        const actuel = indices['1028001'] && indices['1028001'].actuel;
        return { P: actuel ? actuel.P : null, sim: window.simulerIndices('1028001', 'sommative').P };
    });
    // eslint-disable-next-line no-console
    console.log('1028 · calcul :', JSON.stringify(calcul));
    expect(calcul).toEqual({ P: 57, sim: 57 });

    // Ce que voient l'enseignant et l'élève — MESURÉ (§ 2.4), journalisé pour la demande de relecture.
    await page.evaluate(() => { window.afficherSousSection('evaluations-liste'); if (typeof window.initialiserListeEvaluations === 'function') window.initialiserListeEvaluations(); });
    await page.waitForTimeout(2000);
    const liste = await page.evaluate(() => {
        const tr = document.querySelector('tr[data-evaluation-id="EV1"]');
        return tr ? Array.from(tr.querySelectorAll('td')).map(td => td.textContent.replace(/\s+/g, ' ').trim()) : null;
    });
    // eslint-disable-next-line no-console
    console.log('1028 · la Liste (ligne EV1) :', JSON.stringify(liste));
    expect(liste, 'la ligne de la copie se voit').not.toBeNull();
    expect(liste, 'seconde retouche : aucune cellule ne dit « M »').not.toContain('M');
    expect(liste, 'troisième retouche : la colonne « Statut » ne dit plus « 0 »').not.toContain('0');
    expect(liste.filter(c => c === '--'), 'le statut, le niveau et la note disent « -- »').toHaveLength(3);

    await page.evaluate(() => window.modifierEvaluation('EV1'));
    await attendreRepos(page);
    const ecran = await page.evaluate(() => {
        const t = (id) => { const el = document.getElementById(id); return el ? el.textContent.replace(/\s+/g, ' ').trim() : null; };
        const vu = (id) => { const el = document.getElementById(id); return !!(el && el.offsetParent !== null && getComputedStyle(el).display !== 'none'); };
        return { note: t('noteProduction1'), niveau: t('niveauProduction1'), ligneRemise: t('noteRemise1'), libelle: t('libelleNonRecevable1'),
            vus: { note: vu('noteProduction1'), niveau: vu('niveauProduction1'), libelle: vu('libelleNonRecevable1') } };
    });
    // eslint-disable-next-line no-console
    console.log('1028 · le formulaire, verrouillée :', JSON.stringify(ecran));
    expect(ecran.vus, 'la note et le niveau cèdent leur place au libellé').toEqual({ note: false, niveau: false, libelle: true });
    expect(ecran.libelle).toBe('Non recevable (Plagiat)');

    await page.evaluate(() => window.travauxExportPDF.exporterDossierComplet('1028001', 'P1'));
    await expect.poll(() => page.evaluate(() => window._pdf1028.length)).toBe(1);
    const pdf = await page.evaluate(() => window._feedback1028[window._feedback1028.length - 1]);
    // eslint-disable-next-line no-console
    console.log('1028 · le PDF de l’élève :', JSON.stringify(pdf));
    expect(pdf.statutIntegrite).toBe('plagiat');
    const textePdf = await page.evaluate(() => window._html1028[window._html1028.length - 1]);
    expect(textePdf).toContain('Non recevable (Plagiat)');
    expect(textePdf, 'ni sa note').not.toMatch(/87[,.]5/);
    expect(textePdf, 'ni son niveau général').not.toMatch(/Niveau général · /i);

    expect(await copieEnBase(page), 'rien n’a réécrit la copie').toEqual(base);
    expect(erreurs, erreurs.join(' | ')).toEqual([]);
});

// ↻ TROISIÈME RETOUCHE (relecture de Cowork, 28 oct., 7 h 33) — UNE REPRISE NAÎT « RECEVABLE ». Depuis c177cc36, le statut
// fait la note et l'affichage : une reprise accordée après un plagiat, qui recopiait le statut de son originale, valait 0
// et se montrait « Non recevable ». La reprise est une nouvelle remise, que rien n'a encore jugée. L'originale garde le sien.
test('une reprise accordée après un plagiat naît « Recevable » : sa ligne, son formulaire ; l’originale garde « plagiat »', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('dialog', (d) => { erreurs.push('DIALOGUE : ' + d.message()); d.dismiss().catch(() => {}); });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && typeof window.modifierEvaluation === 'function'
        && typeof window.appliquerJetonReprise === 'function' && window.syntheseRetroactionData, null, { timeout: 20000 });
    await page.evaluate('(' + MONTER + ')(' + JSON.stringify({ T }) + ')');
    await page.evaluate((t) => {
        const evs = window.db.getSync(t + '_evaluationsSauvegardees', []);
        Object.assign(evs.find(e => e.id === 'EV1'), { statutIntegrite: 'plagiat', notesIntegrite: 'Preuves fictives.', verrouillee: true });
        window.db.setSync(t + '_evaluationsSauvegardees', evs);   // security-ok: fixture littérale du banc
    }, T);

    const reprise = await page.evaluate(async () => {
        const r = await window.appliquerJetonReprise('EV1', true, { silencieux: true });
        return r ? { id: r.id, statutIntegrite: r.statutIntegrite, notesIntegrite: r.notesIntegrite } : null;
    });
    // eslint-disable-next-line no-console
    console.log('1028 · la reprise, en base :', JSON.stringify(reprise));
    expect(reprise, 'la reprise est créée').not.toBeNull();
    const enBase = await page.evaluate((t) => (window.db.getSync(t + '_evaluationsSauvegardees', []) || [])
        .filter(e => e.productionId === 'P1').map(e => ({ id: e.id, statut: e.statutIntegrite, notes: e.notesIntegrite, remplacee: !!e.remplaceeParId })), T);
    expect(enBase.find(e => e.id === 'EV1'), 'l’originale garde son statut et ses preuves').toEqual({ id: 'EV1', statut: 'plagiat', notes: 'Preuves fictives.', remplacee: true });
    expect(enBase.find(e => e.id === reprise.id), 'la reprise ne recopie ni le statut ni les preuves').toEqual({ id: reprise.id, statut: undefined, notes: undefined, remplacee: false });

    await page.evaluate(() => { window.afficherSection('evaluations'); window.afficherSousSection('evaluations-liste'); if (typeof window.initialiserListeEvaluations === 'function') window.initialiserListeEvaluations(); });
    await page.waitForTimeout(2000);
    const ligne = await page.evaluate((id) => {
        const tr = document.querySelector(`tr[data-evaluation-id="${id}"]`);
        return tr ? Array.from(tr.querySelectorAll('td')).map(td => td.textContent.replace(/\s+/g, ' ').trim()) : null;
    }, reprise.id);
    // eslint-disable-next-line no-console
    console.log('1028 · la Liste (ligne de la reprise) :', JSON.stringify(ligne));
    expect(ligne, 'la ligne de la reprise se voit').not.toBeNull();
    // Sa pastille est celle d'une reprise ; « (était Non recevable (Plagiat)) » y nomme l'ORIGINALE (seconde retouche).
    expect(ligne, 'la reprise ne porte pas la pastille « Non recevable »').not.toContain('Non recevable (Plagiat)');
    expect(ligne).toContain('Reprise (était Non recevable (Plagiat))');
    expect(ligne, 'elle attend sa réévaluation').toContain('À réévaluer');

    await page.evaluate((id) => window.modifierEvaluation(id), reprise.id);
    await page.waitForFunction((id) => window.evaluationEnCours && window.evaluationEnCours.idModification === id, reprise.id, { timeout: 15000 });
    await page.waitForTimeout(2500);
    const ecran = await page.evaluate(() => {
        const vu = (id) => { const el = document.getElementById(id); return !!(el && el.offsetParent !== null && getComputedStyle(el).display !== 'none'); };
        return { statut: document.getElementById('statutIntegrite').value, notes: document.getElementById('notesIntegrite').value,
            libelle: vu('libelleNonRecevable1'), note: vu('noteProduction1'), avis: !!document.getElementById('message-non-recevable') };
    });
    // eslint-disable-next-line no-console
    console.log('1028 · le formulaire de la reprise :', JSON.stringify(ecran));
    expect(ecran).toEqual({ statut: 'recevable', notes: '', libelle: false, note: true, avis: false });
    expect(erreurs, erreurs.join(' | ')).toEqual([]);
});

// ↻ QUATRIÈME RETOUCHE (relecture de Cowork, 28 oct., 8 h 20) — UNE REPRISE ACCORDÉE À UNE COPIE NON RECEVABLE PART VIDE.
// La décision de Grégoire de 6 h 46 : les niveaux d'une copie non recevable ne se lisent nulle part. La reprise les recopiait
// (« l'enseignant les modifiera ») : « M » et « 87,5 % » sur sa ligne, E et M dans ses menus, jusqu'à la réévaluation.
// Une reprise ORDINAIRE garde ce comportement (témoin : EV2, recevable). Les deux originales ne bougent pas.
test('une reprise accordée à une copie non recevable part vide ; celle d’une copie recevable garde ses niveaux ; les originales ne bougent pas', async ({ page }) => {
    test.setTimeout(150000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('dialog', (d) => { erreurs.push('DIALOGUE : ' + d.message()); d.dismiss().catch(() => {}); });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && typeof window.modifierEvaluation === 'function'
        && typeof window.appliquerJetonReprise === 'function' && window.syntheseRetroactionData, null, { timeout: 20000 });
    await page.evaluate('(' + MONTER + ')(' + JSON.stringify({ T }) + ')');
    // L'originale porte tout ce qu'une copie évaluée peut porter : niveaux, note, portée, rétroaction réécrite, points, comptes.
    await page.evaluate((t) => {
        const evs = window.db.getSync(t + '_evaluationsSauvegardees', []);
        Object.assign(evs.find(e => e.id === 'EV1'), { statutIntegrite: 'plagiat', notesIntegrite: 'Preuves fictives.', verrouillee: true,
            retroactionReecrite: true, pointsAnalytiques: { c1: 9 }, donneesAlgorithmiques: { c2: { erreurs: 3, mots: 300 } } });
        window.db.setSync(t + '_evaluationsSauvegardees', evs);   // security-ok: fixture littérale du banc
    }, T);
    const originales = await page.evaluate((t) => window.db.getSync(t + '_evaluationsSauvegardees', []), T);

    const CHAMPS = ['criteres', 'noteFinale', 'niveauFinal', 'ponderationCouverte', 'pointsAnalytiques', 'donneesAlgorithmiques',
        'retroactionFinale', 'retroactionReecrite'];
    const reprises = await page.evaluate(async (champs) => {
        const lire = (r) => r ? Object.assign({ id: r.id }, ...champs.map(c => ({ [c]: r[c] }))) : null;
        return { nr: lire(await window.appliquerJetonReprise('EV1', true, { silencieux: true })),
            rec: lire(await window.appliquerJetonReprise('EV2', true, { silencieux: true })) };
    }, CHAMPS);
    // eslint-disable-next-line no-console
    console.log('1028 · reprise de la non recevable, en base :', JSON.stringify(reprises.nr));
    // eslint-disable-next-line no-console
    console.log('1028 · reprise de la recevable (témoin) :', JSON.stringify(reprises.rec));
    expect(reprises.nr && reprises.rec, 'les deux reprises sont créées').toBeTruthy();
    expect(reprises.nr, 'aucun niveau, aucune note, aucun point, aucun compte, aucune rétroaction de l’originale').toEqual({ id: reprises.nr.id,
        criteres: [], noteFinale: undefined, niveauFinal: undefined, ponderationCouverte: undefined, pointsAnalytiques: {},
        donneesAlgorithmiques: {}, retroactionFinale: undefined, retroactionReecrite: undefined });
    const ev2 = originales.find(e => e.id === 'EV2');
    expect(reprises.rec, 'témoin : la reprise ordinaire part des niveaux de l’originale').toEqual(Object.assign({ id: reprises.rec.id },
        ...CHAMPS.map(c => ({ [c]: ev2[c] }))));

    const apres = await page.evaluate((t) => window.db.getSync(t + '_evaluationsSauvegardees', []), T);
    const sansMarques = (e) => { const c = Object.assign({}, e); ['remplaceeParId', 'dateRemplacement', 'archivee', 'dateArchivage', 'journal'].forEach(k => delete c[k]); return c; };
    for (const id of ['EV1', 'EV2']) {
        expect(sansMarques(apres.find(e => e.id === id)), id + ' : l’originale ne bouge pas (hors les marques du remplacement)')
            .toEqual(sansMarques(originales.find(e => e.id === id)));
    }

    // Ce que l'écran en montre : la ligne de la Liste, puis le formulaire.
    await page.evaluate(() => { window.afficherSection('evaluations'); window.afficherSousSection('evaluations-liste'); if (typeof window.initialiserListeEvaluations === 'function') window.initialiserListeEvaluations(); });
    await page.waitForTimeout(2000);
    const ligne = await page.evaluate((id) => {
        const tr = document.querySelector(`tr[data-evaluation-id="${id}"]`);
        return tr ? Array.from(tr.querySelectorAll('td')).map(td => td.textContent.replace(/\s+/g, ' ').trim()) : null;
    }, reprises.nr.id);
    // eslint-disable-next-line no-console
    console.log('1028 · la Liste (ligne de la reprise vide) :', JSON.stringify(ligne));
    expect(ligne, 'la ligne de la reprise se voit').not.toBeNull();
    expect(ligne, 'ni « M »').not.toContain('M');
    expect(ligne.join(' | '), 'ni « 87,5 »').not.toMatch(/87[,.]5/);
    expect(ligne, 'elle attend sa réévaluation').toContain('À réévaluer');

    await page.evaluate((id) => window.modifierEvaluation(id), reprises.nr.id);
    await page.waitForFunction((id) => window.evaluationEnCours && window.evaluationEnCours.idModification === id, reprises.nr.id, { timeout: 15000 });
    await page.waitForTimeout(3500);
    const ecran = await page.evaluate(() => {
        const t = (id) => { const el = document.getElementById(id); return el ? el.textContent.replace(/\s+/g, ' ').trim() : null; };
        const menu = (id) => { const el = document.getElementById('eval_' + id); return el ? el.value : null; };
        return { c1: menu('c1'), c2: menu('c2'), note: t('noteProduction1'), niveau: t('niveauProduction1'),
            retroaction: (document.getElementById('retroactionFinale1') || {}).value };
    });
    // eslint-disable-next-line no-console
    console.log('1028 · le formulaire de la reprise vide :', JSON.stringify(ecran));
    expect([ecran.c1, ecran.c2], 'aucun niveau de critère choisi').toEqual(['', '']);
    expect(ecran.note, 'ni sa note').not.toMatch(/87[,.]5/);
    expect(ecran.retroaction, 'ni la rétroaction de l’originale').not.toContain('Rétroaction fictive.');
    expect(erreurs, erreurs.join(' | ')).toEqual([]);
});
