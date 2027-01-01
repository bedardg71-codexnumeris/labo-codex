import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #1082, lot C de la 1.300 (24 déc. 2026) — les écarts d'Évaluation qui se jugent dans un vrai navigateur.
//
// 5.146 · LE JETON DE DÉLAI SANS ÉVALUATION PARLE COMME LA REPRISE. Mesuré avant le correctif (Chromium) : la case
// « Délai » cochée sur une copie qui n'a pas encore d'évaluation se décochait toute seule au redessin suivant ; aucun
// jeton n'était appliqué et rien ne le disait. La reprise, elle, disait « Choisis d'abord un niveau : l'évaluation
// n'existe pas encore. » (mots acceptés le 27 sept. 2026). Le délai dit maintenant la même phrase.
//
// 5.18, 5.20 · LE FILTRE « STATUT » DE LA LISTE S'ACCORDE AU FÉMININ (décision de Grégoire, 13 oct. 2026).
//
// Le montage est celui de `deux-barres-evaluer.spec.js` : deux élèves fictives, une seule a une évaluation.
// Aucun `page.click` ni `waitForTimeout` (règle du 4 septembre). Noms fictifs (règle 6).

test.use({ viewport: { width: 1180, height: 820 } });

const MOTS = 'Choisis d\'abord un niveau : l\'évaluation n\'existe pas encore.';

async function ouvrir(page) {
    await page.goto(indexHtml); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.db !== 'undefined' && window.db.ready && window.travauxUI && window.travauxStockage
        && typeof window.executerActionEval === 'function', null, { timeout: 30000 });
    await page.evaluate(() => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        const T = 't1082', coursId = 'cours-1082';
        const criteres = ['Structure', 'Rigueur'].map((nom, i) => ({ id: 'c' + i, nom, ponderation: 50, type: 'holistique', description: 'Description de ' + nom }));
        const niveaux = [{ code: 'I', nom: 'Insuffisant', min: 0, max: 54, valeurCalcul: 40 }, { code: 'M', nom: 'Maîtrisé', min: 55, max: 100, valeurCalcul: 80 }];
        const eleves = [['Attentive', 'Chouette'], ['Patiente', 'Loutre']].map(([nom, prenom], i) => ({ da: 'TC' + i, nom, prenom, groupe: '01', coursId, groupeCoursId: 'GCC' }));
        window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre témoin', annee: 2026, session: 'A', actif: true }]);
        window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Écriture et littérature' }]);
        window.db.setSync(T + '_groupesCours', [{ id: 'GCC', trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'sommative', actif: true }]);
        window.db.setSync(T + '_groupeEtudiants', eleves);
        window.db.setSync(T + '_productions', [{ id: 'pC', titre: 'Rédaction', type: 'travail', ponderation: 60, grilleId: 'GC', echelleId: 'EC', groupeCoursId: 'GCC', description: 'Activité fictive' }]);
        window.db.setSync(T + '_grillesTemplates', [{ id: 'GC', nom: 'Grille témoin', type: 'holistique', criteres }]);
        window.db.setSync(T + '_echellesTemplates', [{ id: 'EC', nom: 'Échelle témoin', niveaux }]);
        window.db.setSync(T + '_evaluationsSauvegardees', []);
        window.db.setSync(T + '_fichiersTravaux', eleves.map((e, i) => ({
            id: 'FC' + i, etudiantDA: e.da, productionId: 'pC', coursId, groupeCoursId: 'GCC', nomFichier: 'FICTIF_' + i + '.png', typeMIME: 'image/png', tailleFichier: 70, nombrePages: 1,
            stockage: 'indexeddb', thumbnailDataUrl: '', dateImport: '2026-10-01T12:00:00.000Z', dateModification: '2026-10-01T12:00:00.000Z', source: 'import-local', importePar: 'single', statut: 'present'
        })));
        window.trimestreActif = T;
        window.db.setSync('trimestreActif', T);
        window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: 'GCC' });
        window.db.setSync('groupeCoursActif', { id: 'GCC', trimestreId: T });
        window.definirPreference('accompagnementActif', false);
        window.db.setSync(T + '_modalitesEvaluation', { configurationJetons: { jetonsActif: true, nombreParEleve: 2 } });
        const cv = document.createElement('canvas'); cv.width = 600; cv.height = 800;
        const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, 600, 800);
        const octets = Uint8Array.from(atob(cv.toDataURL('image/png').split(',')[1]), (c) => c.charCodeAt(0));
        const copie = new Blob([octets], { type: 'image/png' });
        window.travauxStockage.recupererBlob = async function () { return copie; };
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
    });
    await page.evaluate(() => window.afficherSection('evaluations'));
    await page.waitForFunction(() => !!document.querySelector('#section-evaluations.active'), null, { timeout: 10000 });
    // pause-gardee : l'initialisation du module, lancée à +100 ms (#761), ne laisse aucune trace dans le DOM.
    await page.evaluate(() => new Promise((r) => setTimeout(r, 400)));
}

const evaluationsDe = (page, da) => page.evaluate((da) => (window.db.getSync(window.cle('evaluationsSauvegardees'), []) || [])
    .filter((e) => e.etudiantDA === da).map((e) => ({ delai: e.jetonDelaiApplique === true })), da);
const avisRouges = (page) => page.locator('.notification-erreur .notification-texte');

test('#1082 · 5.146 · sans évaluation, cocher « Délai » décoche la case et dit la phrase de la reprise ; avec une évaluation, le jeton s\'applique', async ({ page }) => {
    await ouvrir(page);
    await page.evaluate(() => window.executerActionEval({ value: 'evaluer|TC1|pC' }));
    await page.waitForFunction(() => window.travauxVisionneuse?.getFichierActuel?.()?.id === 'FC1' && window.travauxUI.getModeCourant() === 'evaluer'
        && !!document.getElementById('eval_c0') && !!document.getElementById('checkboxJetonDelai'), null, { timeout: 15000 });
    expect(await evaluationsDe(page, 'TC1'), 'au départ, la copie n\'a pas d\'évaluation').toEqual([]);

    // Le geste : la case « Délai », avant tout niveau.
    await page.evaluate(() => document.getElementById('checkboxJetonDelai').click());
    await expect(avisRouges(page).filter({ hasText: MOTS })).toHaveCount(1);
    expect(await page.evaluate(() => document.getElementById('checkboxJetonDelai').checked), 'la case est décochée').toBe(false);
    expect(await evaluationsDe(page, 'TC1'), 'rien n\'est créé').toEqual([]);

    // Témoin : un niveau choisi, l'évaluation s'enregistre toute seule ; la même case applique alors le jeton.
    // L'enregistrement automatique ignore les gestes tant que la copie se charge (`_autoSaveSuspendu`, #960).
    await page.waitForFunction(() => window._autoSaveSuspendu !== true && !(window._chargementsEvaluationEnCours > 0), null, { timeout: 10000 });
    await page.evaluate(() => { const s = document.getElementById('eval_c0'); s.value = 'M'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.waitForFunction(() => !!(window.evaluationEnCours && window.evaluationEnCours.idModification)
        && (window.db.getSync(window.cle('evaluationsSauvegardees'), []) || []).some((e) => e.etudiantDA === 'TC1'), null, { timeout: 10000 });
    await page.waitForFunction(() => !!document.getElementById('checkboxJetonDelai'));
    await page.evaluate(() => document.getElementById('checkboxJetonDelai').click());
    await page.waitForFunction(() => (window.db.getSync(window.cle('evaluationsSauvegardees'), []) || []).some((e) => e.etudiantDA === 'TC1' && e.jetonDelaiApplique === true), null, { timeout: 10000 });
    await expect(avisRouges(page).filter({ hasText: MOTS }), 'aucun second avis rouge').toHaveCount(1);
});

test('#1082 · 5.18, 5.20 · le filtre Statut de la Liste s\'accorde au féminin, dans l\'ordre arrêté', async ({ page }) => {
    await ouvrir(page);
    const libelles = await page.evaluate(() => Array.from(document.querySelectorAll('#filtre-statut-eval option')).map((o) => o.textContent.trim()));
    expect(libelles).toEqual(['Toutes', 'Non reçue', 'Reçue', 'Importée', 'Annotée', 'Évaluée', 'Non verrouillée', 'Non évaluée', 'Non associée',
        'Jeton de délai', 'Jeton de reprise', 'Jeton de reprise ciblée', 'Tous les jetons', 'Remplacée']);
    // Les valeurs ne bougent pas : le filtre retenu les mémorise (`etat.statut`).
    const valeurs = await page.evaluate(() => Array.from(document.querySelectorAll('#filtre-statut-eval option')).map((o) => o.value));
    expect(valeurs.slice(0, 9)).toEqual(['', 'non-recu', 'recu', 'importe', 'annote', 'evalue', 'non-enregistree', 'non-evalue', 'non-associe']);
});

// 1er janv. 2027 — la règle d'une annotation réelle vit dans `travauxUI` ; lue par son nom nu, elle était introuvable, et une
// copie annotée restait « Importée » dans la Liste.
test('Liste : une copie annotée est « Annotée » ; une annotation vide la laisse « Importée »', async ({ page }) => {
    await ouvrir(page);
    await page.evaluate(() => window.db.setSync(window.cle('annotationsTravaux'), [
        { fichierId: 'FC0', pages: { 1: { strokes: [{ points: [[1, 1], [2, 2]] }] } } }, { fichierId: 'FC1', pages: { 1: { strokes: [] } } }]));
    await page.evaluate(() => window.afficherSousSection('evaluations-liste'));
    const liste = page.locator('#evaluations-liste');
    await expect(liste.getByText('Annotée', { exact: true }).locator('visible=true')).toHaveCount(1);
    await expect(liste.getByText('Importée', { exact: true }).locator('visible=true')).toHaveCount(1);
});
