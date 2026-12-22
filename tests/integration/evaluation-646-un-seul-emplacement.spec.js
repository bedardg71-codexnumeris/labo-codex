import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// PORTE #646 (9 déc. 2026) — `evaluationEnCours` : UN SEUL EMPLACEMENT SOUS UN SEUL NOM.
//
// Constat du 31 août 2026 : `js/config.js` déclarait `let evaluationEnCours = null`. Un `let` de premier niveau ne
// crée aucune propriété sur `window` : le nom nu et `window.evaluationEnCours` étaient deux emplacements. Les
// chargeurs écrivaient l'un, le calcul l'autre, et plusieurs correctifs (#674, #699, #919, #1142) ont appris à lire
// les deux. Décision de Grégoire, 9 déc. 2026, 18 h 07 : « Prouver puis corriger cette nuit ».
//
// Ce banc prouve d'abord (rouge sur le code de la 1.270, 3e79f2d5) :
//   (1) le fait de langage : le nom existe sur `window`, et écrire l'un se lit par l'autre, dans les deux sens ;
//   (2) le flux sans copie : après « Évaluer » depuis la Liste, les deux noms rendent le MÊME objet ;
//   (4) la garde qui accompagne l'unification (verte avant comme après, rouge si la garde manque) : l'id de
//       l'évaluation ouverte et la production choisie vivent maintenant dans le même objet ; changer de
//       production sous le même élève doit ouvrir l'évaluation de CETTE production, et « Verrouiller » écrire en elle.
//   (3) le symptôme de #1064 (1) : verrouiller puis déverrouiller aussitôt, sans copie ouverte, répondait
//       « Impossible de modifier une évaluation verrouillée » et l'évaluation restait verrouillée.
// Montage : celui du banc #919 (page fraîche, « Évaluer » depuis la Liste, les vrais boutons). Noms fictifs.

const T = 't646';

async function monter(page) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(`pageerror: ${e.message}`));
    page.on('dialog', (d) => { erreurs.push(`dialogue: ${d.message()}`); d.dismiss().catch(() => {}); });
    await page.goto(indexHtml); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.db !== 'undefined' && typeof window.evaluerProduction === 'function'
        && typeof window.executerActionEval === 'function' && typeof window.sauvegarderEvaluation === 'function');
    await page.evaluate((T) => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        const coursId = 'cours-919';
        window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre sans copie', annee: 2024, session: 'A', actif: true }]);
        window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Écriture et littérature' }]);
        window.db.setSync(T + '_groupesCours', [{ id: 'GC_919', trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'sommative', actif: true }]);
        window.db.setSync(T + '_groupeEtudiants', [{ da: 'TEST919', nom: 'Gagnon', prenom: 'Léa', groupe: '01', coursId, groupeCoursId: 'GC_919' }]);
        window.db.setSync(T + '_productions', [
            { id: 'p919', titre: 'Analyse', type: 'travail', ponderation: 50, grilleId: 'G919', echelleId: 'E919', groupeCoursId: 'GC_919' },
            { id: 'p920', titre: 'Dissertation', type: 'travail', ponderation: 50, grilleId: 'G919', echelleId: 'E919', groupeCoursId: 'GC_919' }]);
        window.db.setSync(T + '_grillesTemplates', [{ id: 'G919', nom: 'Grille témoin', type: 'holistique', criteres: [
            { id: 'c1', nom: 'Contenu', ponderation: 100, type: 'holistique' }] }]);
        window.db.setSync(T + '_echellesTemplates', [{ id: 'E919', nom: 'IDME témoin', niveaux: [
            { code: 'I', nom: 'Insuffisant', min: 0, max: 54, valeurCalcul: 40 },
            { code: 'M', nom: 'Maîtrisé', min: 55, max: 89, valeurCalcul: 80 },
            { code: 'E', nom: 'Étendu', min: 90, max: 100, valeurCalcul: 95 }] }]);
        window.db.setSync(T + '_evaluationsSauvegardees', [{
            id: 'EVAL919', etudiantDA: 'TEST919', productionId: 'p919', grilleId: 'G919', echelleId: 'E919', cartoucheId: '',
            groupeCoursId: 'GC_919', coursId, statutRemise: 'remis', statutIntegrite: 'recevable',
            criteres: [{ critereId: 'c1', niveauSelectionne: 'M' }], noteFinale: 80,
            dateEvaluation: '2024-10-20T12:00:00.000Z', verrouillee: false
        }, {
            id: 'EVAL920', etudiantDA: 'TEST919', productionId: 'p920', grilleId: 'G919', echelleId: 'E919', cartoucheId: '',
            groupeCoursId: 'GC_919', coursId, statutRemise: 'remis', statutIntegrite: 'recevable',
            criteres: [{ critereId: 'c1', niveauSelectionne: 'I' }], noteFinale: 40,
            dateEvaluation: '2024-10-27T12:00:00.000Z', verrouillee: false
        }]);
        window.trimestreActif = T;
        window.db.setSync('trimestreActif', T);
        window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: 'GC_919' });
        window.db.setSync('groupeCoursActif', { id: 'GC_919', trimestreId: T });
    }, T);
    return erreurs;
}

async function ouvrirSansCopie(page) {
    await page.evaluate(() => window.executerActionEval({ value: 'evaluer|TEST919|p919' }));
    await page.waitForFunction(() => (document.getElementById('selectEtudiantEval') || {}).value === 'TEST919'
        && (document.getElementById('eval_c1') || {}).value === 'M', null, { timeout: 10000 });
}

const lireEvaluation = (page) => page.evaluate((T) => {
    const e = window.db.getSync(T + '_evaluationsSauvegardees', []).find((x) => x.id === 'EVAL919');
    return e ? { verrouillee: e.verrouillee === true, c1: ((e.criteres || []).find((c) => c.critereId === 'c1') || {}).niveauSelectionne } : null;
}, T);

test('#646 · fait de langage : le nom nu et `window.evaluationEnCours` sont un seul emplacement', async ({ page }) => {
    const erreurs = await monter(page);
    const mesure = await page.evaluate(() => {
        const surWindow = 'evaluationEnCours' in window;
        const temoinA = { marqueur: 'ecrit-par-window' };
        window.evaluationEnCours = temoinA;
        // eslint-disable-next-line no-undef
        const nuLitWindow = evaluationEnCours === temoinA;
        const temoinB = { marqueur: 'ecrit-par-le-nom-nu' };
        // eslint-disable-next-line no-undef
        evaluationEnCours = temoinB;
        const windowLitNu = window.evaluationEnCours === temoinB;
        // eslint-disable-next-line no-undef
        evaluationEnCours = null;
        return { surWindow, nuLitWindow, windowLitNu };
    });
    expect(mesure).toEqual({ surWindow: true, nuLitWindow: true, windowLitNu: true });
    expect(erreurs).toEqual([]);
});

test('#646 · sans copie, « Évaluer » depuis la Liste : les deux noms rendent le même objet, qui porte l\'élève', async ({ page }) => {
    const erreurs = await monter(page);
    await ouvrirSansCopie(page);
    const mesure = await page.evaluate(() => ({
        // eslint-disable-next-line no-undef
        memeObjet: window.evaluationEnCours === evaluationEnCours,
        // eslint-disable-next-line no-undef
        daNu: (evaluationEnCours || {}).etudiantDA || null,
        daWindow: (window.evaluationEnCours || {}).etudiantDA || null
    }));
    expect(mesure).toEqual({ memeObjet: true, daNu: 'TEST919', daWindow: 'TEST919' });
    expect(erreurs).toEqual([]);
});

test('#1064 (1) · sans copie : verrouiller, puis déverrouiller aussitôt, déverrouille sans refus', async ({ page }) => {
    const erreurs = await monter(page);
    const refus = [];
    await ouvrirSansCopie(page);
    await page.evaluate(() => {
        const d = window.notifications.erreur;
        window.__refus646 = [];
        window.notifications.erreur = function (titre, details) { window.__refus646.push(titre + ' | ' + (details || '')); return d.apply(this, arguments); };
    });

    // Verrouiller : le vrai bouton.
    await page.evaluate(() => document.getElementById('btnVerrouillerEvaluation').click());
    await page.waitForFunction((T) => (window.db.getSync(T + '_evaluationsSauvegardees', []).find((x) => x.id === 'EVAL919') || {}).verrouillee === true,
        T, { timeout: 10000 });
    expect(await lireEvaluation(page), 'verrouillée par le premier geste').toEqual({ verrouillee: true, c1: 'M' });

    // Déverrouiller aussitôt : le même bouton.
    await page.evaluate(() => document.getElementById('btnVerrouillerEvaluation').click());
    await page.waitForFunction((T) => (window.db.getSync(T + '_evaluationsSauvegardees', []).find((x) => x.id === 'EVAL919') || {}).verrouillee !== true,
        T, { timeout: 5000 }).catch(() => {});
    refus.push(...await page.evaluate(() => window.__refus646));

    expect(refus, 'aucun refus : « Impossible de modifier une évaluation verrouillée » était le symptôme').toEqual([]);
    expect(await lireEvaluation(page), 'déverrouillée, niveau intact').toEqual({ verrouillee: false, c1: 'M' });
    expect(await page.evaluate((T) => window.db.getSync(T + '_evaluationsSauvegardees', []).length, T), 'ni perdue, ni doublée').toBe(2);
    expect(erreurs).toEqual([]);
});

test('#646 · sans copie, même élève, autre production : c\'est l\'évaluation de cette production qui s\'ouvre et qui est écrite', async ({ page }) => {
    const erreurs = await monter(page);
    await ouvrirSansCopie(page);
    // Verrouiller puis déverrouiller : l'id de EVAL919 est posé sur l'évaluation en cours, et il y reste.
    await page.evaluate(() => document.getElementById('btnVerrouillerEvaluation').click());
    await page.waitForFunction((T) => (window.db.getSync(T + '_evaluationsSauvegardees', []).find((x) => x.id === 'EVAL919') || {}).verrouillee === true, T, { timeout: 10000 });

    // L'autre production, par le vrai menu.
    await page.evaluate(() => {
        const menu = document.getElementById('selectProduction1');
        menu.value = 'p920';
        menu.dispatchEvent(new Event('change', { bubbles: true }));
    });
    // Le chargeur a fini quand le niveau est au menu ET que l'id de l'évaluation est posé (ou, sans la garde, jamais).
    await page.waitForFunction(() => (document.getElementById('eval_c1') || {}).value === 'I'
        // eslint-disable-next-line no-undef
        && (evaluationEnCours || {}).idModification === 'EVAL920', null, { timeout: 10000 }).catch(() => {});
    const ouverte = await page.evaluate(() => ({
        c1: (document.getElementById('eval_c1') || {}).value,
        // eslint-disable-next-line no-undef
        id: (evaluationEnCours || {}).idModification || null,
        // eslint-disable-next-line no-undef
        production: (evaluationEnCours || {}).productionId || null
    }));
    expect(ouverte, 'le formulaire porte l\'évaluation de la seconde production').toEqual({ c1: 'I', id: 'EVAL920', production: 'p920' });

    await page.evaluate(() => {
        const niveau = document.getElementById('eval_c1');
        niveau.value = 'E';
        niveau.dispatchEvent(new Event('change', { bubbles: true }));
        document.getElementById('btnVerrouillerEvaluation').click();
    });
    await page.waitForFunction((T) => (window.db.getSync(T + '_evaluationsSauvegardees', []).find((x) => x.id === 'EVAL920') || {}).verrouillee === true, T, { timeout: 10000 }).catch(() => {});
    const stock = await page.evaluate((T) => window.db.getSync(T + '_evaluationsSauvegardees', [])
        .map((e) => ({ id: e.id, production: e.productionId, c1: ((e.criteres || []).find((c) => c.critereId === 'c1') || {}).niveauSelectionne, verrouillee: e.verrouillee === true })), T);
    expect(stock, 'chacune sa production et son niveau : rien d\'écrit dans l\'évaluation d\'avant').toEqual([
        { id: 'EVAL919', production: 'p919', c1: 'M', verrouillee: true },
        { id: 'EVAL920', production: 'p920', c1: 'E', verrouillee: true }]);
    expect(erreurs).toEqual([]);
});
