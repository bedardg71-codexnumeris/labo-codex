import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// LOT A DE LA 1.293 (23 déc. 2026) — DEUX PARCOURS À L'ÉCRAN, sur les modules réels. Noms fictifs.
//
// #738  L'ÉCRAN PRODUIT BIEN LA COPIE « ÉVALUÉE PUIS NON REÇU » : une évaluation enregistrée dont on remet le menu
//       « Remise » à « Non reçu », puis qu'on enregistre, garde ses critères et sa note. La note du cours la compte
//       alors comme la pratique compte un travail non remis (cumulative sans règle écrite : 0), et revient quand le
//       statut revient. Avant le lot : la note de l'évaluation gardée comptait telle quelle (89).
// #1366 L'APERÇU PDF DE « EXPORTER ET ARCHIVER » MONTRE L'ÉVALUATION QUE L'EXPORT ENVOIE : avec deux évaluations
//       actives pour la même production (un doublon à notes divergentes), la verrouillée, pas la plus récente.
//       Avant le lot : la rétroaction de la plus récente (banc joué rouge sur la base, 7db7dea).

const T = 'a2026';
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const DA = '2000001';

function ecouter(page) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(`pageerror: ${e.message}`));
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    return erreurs;
}

async function ouvrirVide(page) {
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
    await page.waitForFunction(() => typeof window.db !== 'undefined' && typeof window.simulerIndices === 'function');
}

/** Une cumulative sans règle du non-remis : Dissertation 40 %, Examen 60 % ; une élève, deux copies. */
async function semer(page, { doublon = false } = {}) {
    await page.evaluate(({ T, DA, doublon }) => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        const coursId = 'cours-rj';
        const niveaux = [
            { code: 'I', nom: 'Insuffisant', min: 0, max: 54, valeurCalcul: 40 },
            { code: 'D', nom: 'En développement', min: 55, max: 74, valeurCalcul: 65 },
            { code: 'M', nom: 'Maîtrisé', min: 75, max: 89, valeurCalcul: 80 },
            { code: 'E', nom: 'Étendu', min: 90, max: 100, valeurCalcul: 95 }
        ];
        window.db.setSync('trimestres', [{ id: T, nom: 'Automne 2026', annee: 2026, session: 'A', actif: true }]);
        window.db.setSync('trimestreActif', T);
        window.trimestreActif = T;
        window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Écriture et littérature' }]);
        window.db.setSync(T + '_groupesCours', [{ id: 'GCRJ', trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'sommative', actif: true }]);
        window.db.setSync('groupeCoursActif', { id: 'GCRJ', trimestreId: T });
        window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: 'GCRJ' });
        window.db.setSync(T + '_groupeEtudiants', [{ da: DA, nom: 'Fictive', prenom: 'Zoé', groupe: '01', coursId, groupeCoursId: 'GCRJ' }]);
        window.db.setSync(T + '_grillesTemplates', [{ id: 'GRJ', nom: 'Grille témoin', criteres: [{ id: 'c1', nom: 'Contenu', ponderation: 100, description: 'Le fond.' }] }]);
        window.db.setSync(T + '_echellesTemplates', [{ id: 'ERJ', nom: 'IDME témoin', niveaux }]);
        window.db.setSync(T + '_productions', [
            { id: 'P1', titre: 'Dissertation', type: 'travail', ponderation: 40, grilleId: 'GRJ', echelleId: 'ERJ', groupeCoursId: 'GCRJ' },
            { id: 'P2', titre: 'Examen', type: 'examen', ponderation: 60, grilleId: 'GRJ', echelleId: 'ERJ', groupeCoursId: 'GCRJ' }
        ]);
        const ev = (id, productionId, productionNom, niveau, note, plus) => Object.assign({
            id, etudiantDA: DA, etudiantNom: 'Zoé Fictive', groupe: '01', groupeCoursId: 'GCRJ', coursId,
            productionId, productionNom, grilleId: 'GRJ', grilleNom: 'Grille témoin', echelleId: 'ERJ', cartoucheId: '',
            statutRemise: 'evalue', statutIntegrite: 'recevable', dateEvaluation: '2026-11-05T08:00:00.000Z', verrouillee: true,
            criteres: [{ critereId: 'c1', critereNom: 'Contenu', niveauSelectionne: niveau, retroaction: '', ponderation: 100 }],
            noteFinale: note, ponderationCouverte: 100, niveauFinal: niveau, retroactionFinale: 'Retroaction de la copie verrouillee.'
        }, plus || {});
        const evaluations = [ev('EV1', 'P1', 'Dissertation', 'M', 80), ev('EV2', 'P2', 'Examen', 'E', 95)];
        // `doublon` : une seconde évaluation ACTIVE de la Dissertation, plus récente, non verrouillée, placée d'abord.
        if (doublon) evaluations.unshift(ev('EV1_B', 'P1', 'Dissertation', 'I', 40,
            { verrouillee: false, dateEvaluation: '2026-11-08T08:00:00.000Z', retroactionFinale: 'Retroaction du doublon recent.' }));
        window.db.setSync(T + '_evaluationsSauvegardees', evaluations);
        window.db.setSync(T + '_fichiersTravaux', [{
            id: 'FT1', etudiantDA: DA, productionId: 'P1', coursId, groupeCoursId: 'GCRJ',
            nomFichier: 'FICTIF_Dissertation.png', typeMIME: 'image/png', tailleFichier: 70, nombrePages: 1,
            stockage: 'indexeddb', thumbnailDataUrl: '', dateImport: '2026-11-01T12:00:00.000Z', dateModification: '2026-11-01T12:00:00.000Z',
            source: 'import-local', importePar: 'single', statut: 'present'
        }]);
    }, { T, DA, doublon });
}

const noteDuCours = (page) => page.evaluate((da) => {
    const s = window.simulerIndices(da, 'sommative');
    return { P: s.P, constructible: s.noteConstructible !== false };
}, DA);
const copie = (page, id) => page.evaluate(({ T, id }) => {
    const e = (window.db.getSync(T + '_evaluationsSauvegardees', []) || []).find((x) => x.id === id);
    return e && { statutRemise: e.statutRemise, noteFinale: e.noteFinale, niveau: e.criteres[0].niveauSelectionne, verrouillee: !!e.verrouillee };
}, { T, id });

/** Ouvre l'évaluation par « Modifier », pose le menu « Remise », enregistre par le bouton de l'écran. */
async function remettreLeMenuA(page, valeur) {
    await page.evaluate(() => {
        window.chargerListeEtudiantsEval(); window.chargerGroupesEval(); window.chargerProductionsDansSelect();
        window.chargerGrillesDansSelect(); window.chargerEchellePerformance();
        window.modifierEvaluation('EV1');
    });
    // Chargée : l'id posé, l'enregistrement automatique rendu, le niveau du critère et le statut de la copie à l'écran.
    await page.waitForFunction((T) => {
        const e = (window.db.getSync(T + '_evaluationsSauvegardees', []) || []).find((x) => x.id === 'EV1');
        return window.evaluationEnCours && window.evaluationEnCours.idModification === 'EV1' && window._autoSaveSuspendu !== true
            && document.getElementById('remiseProduction1').value === e.statutRemise
            && window.evaluationEnCours.criteres && window.evaluationEnCours.criteres.c1 === 'M';
    }, T, { timeout: 15000 });
    await page.evaluate((valeur) => {
        const sel = document.getElementById('remiseProduction1');
        sel.disabled = false;
        sel.value = valeur;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
    }, valeur);
    await page.evaluate(() => window.sauvegarderEvaluationModifiee());
    await page.waitForFunction(({ T, valeur }) => {
        const e = (window.db.getSync(T + '_evaluationsSauvegardees', []) || []).find((x) => x.id === 'EV1');
        return e && e.statutRemise === valeur && e.verrouillee === true;
    }, { T, valeur }, { timeout: 15000 });
}

test('#738 · à l\'écran : une évaluation remise à « Non reçu » garde ses critères et sa note, et la note du cours la compte comme un non-remis ; « Évalué » la ramène', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = ecouter(page);
    await ouvrirVide(page);
    await semer(page);
    await page.reload(); await attendreApplication(page);
    await page.waitForFunction(() => typeof window.simulerIndices === 'function' && typeof window.modifierEvaluation === 'function');

    // Avant le geste : 80 × 40 % + 95 × 60 % = 89.
    expect(await noteDuCours(page)).toEqual({ P: 89, constructible: true });

    // Le geste : la copie est déverrouillée pour être modifiée, le menu passe à « Non reçu », on enregistre.
    await page.evaluate((T) => {
        const k = T + '_evaluationsSauvegardees';
        window.db.setSync(k, window.db.getSync(k, []).map((e) => (e.id === 'EV1' ? Object.assign({}, e, { verrouillee: false }) : e)));   // security-ok: fixture du banc
    }, T);
    await remettreLeMenuA(page, 'non-recu');
    const apres = await copie(page, 'EV1');
    expect(apres).toMatchObject({ statutRemise: 'non-recu', noteFinale: 80, niveau: 'M' });   // l'évaluation est GARDÉE
    expect(apres.verrouillee).toBe(true);   // « Enregistrer » verrouille : la copie entre donc dans la note

    // La note du cours : 0 × 40 % + 95 × 60 % = 57 (cumulative sans règle écrite : un non-remis vaut 0).
    expect(await noteDuCours(page)).toEqual({ P: 57, constructible: true });

    // Le statut revient : la note revient, sans rien avoir perdu.
    await page.evaluate((T) => {
        const k = T + '_evaluationsSauvegardees';
        window.db.setSync(k, window.db.getSync(k, []).map((e) => (e.id === 'EV1' ? Object.assign({}, e, { verrouillee: false }) : e)));   // security-ok: fixture du banc
    }, T);
    await remettreLeMenuA(page, 'evalue');
    expect(await copie(page, 'EV1')).toMatchObject({ statutRemise: 'evalue', noteFinale: 80, niveau: 'M' });
    expect(await noteDuCours(page)).toEqual({ P: 89, constructible: true });
    expect(erreurs).toEqual([]);
});

test('#1366 · l\'aperçu PDF d\'une copie à deux évaluations actives montre la rétroaction de la verrouillée, celle que l\'export envoie', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = ecouter(page);
    await ouvrirVide(page);
    await semer(page, { doublon: true });
    await page.reload(); await attendreApplication(page);
    await page.waitForFunction(() => window.travauxExportPDF && window.travauxStockage && window.travauxArchivage && typeof pdfjsLib !== 'undefined');

    // Le fichier de la copie : servi de la mémoire (le WebKit éphémère de Playwright refuse un Blob dans IndexedDB).
    await page.evaluate((png) => {
        const octets = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
        window.travauxStockage.recupererBlob = async () => new Blob([octets], { type: 'image/png' });
    }, PNG);

    // Ce que l'export envoie pour cette copie : la verrouillée.
    const exportee = await page.evaluate((da) => window.travauxArchivage.selectionnerEvaluationsLea('P1', da, false).evaluations.map((e) => e.id), DA);
    expect(exportee).toEqual(['EV1']);

    // La page de rétroaction de l'aperçu est une image (html2canvas) : on lit l'évaluation dont elle est construite,
    // à la seule porte par où elle passe (`construireFeedback`), et le texte qu'elle porte.
    await page.evaluate(() => {
        const origine = window.syntheseRetroactionData.construireFeedback;
        window.__apercu = [];
        window.syntheseRetroactionData.construireFeedback = function (evaluation) {
            window.__apercu.push({ id: evaluation.id, retroaction: evaluation.retroactionFinale, note: evaluation.noteFinale });
            return origine.apply(this, arguments);
        };
    });
    await page.evaluate(() => window.travauxExportPDF.previsualiserPDF('FT1'));
    await page.waitForFunction(() => window._previewPDFState && window._previewPDFState.pdfDoc, null, { timeout: 30000 });
    expect(await page.evaluate(() => window._previewPDFState.totalPages)).toBe(2);   // la copie, puis sa page de rétroaction
    expect(await page.evaluate(() => window.__apercu)).toEqual([{ id: 'EV1', retroaction: 'Retroaction de la copie verrouillee.', note: 80 }]);
    expect(erreurs).toEqual([]);
});
