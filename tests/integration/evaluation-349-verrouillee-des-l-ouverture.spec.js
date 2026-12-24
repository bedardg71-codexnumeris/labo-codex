import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #349 (lot C de la 1.294, 23 déc. 2026) : L'ÉVALUATION VERROUILLÉE L'EST DÈS L'OUVERTURE.
//
// `modifierEvaluation` savait dès sa première ligne que l'évaluation était verrouillée, mais ne figeait le
// formulaire qu'à sa toute dernière étape. Entre les deux (quelques dixièmes de seconde, davantage avec une
// copie à ouvrir), les champs paraissaient modifiables. Le banc relève l'état des champs À CHAQUE IMAGE que le
// navigateur peint, et toutes les 5 ms entre elles, du geste jusqu'à la fin du chargement : sous le verrou, aucune
// lecture ne montre un champ actif.
// Montage repris du banc #926 (mêmes données fictives, même trajet par la liste).

const T = 't349';

async function monter(page) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(`pageerror: ${e.message}`));
    page.on('dialog', (d) => { erreurs.push(`dialogue: ${d.message()}`); d.dismiss().catch(() => {}); });
    await page.goto(indexHtml); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.db !== 'undefined' && typeof window.evaluerProduction === 'function'
        && typeof window.executerActionEval === 'function' && typeof window.sauvegarderEvaluation === 'function');
    await page.evaluate((T) => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        const coursId = 'cours-349';
        const commune = { productionId: 'p349', grilleId: 'G349', echelleId: 'E349', cartoucheId: '', groupeCoursId: 'GC_349', coursId,
            statutRemise: 'remis', statutIntegrite: 'recevable' };
        window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre sans copie', annee: 2024, session: 'A', actif: true }]);
        window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Écriture et littérature' }]);
        window.db.setSync(T + '_groupesCours', [{ id: 'GC_349', trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'sommative', actif: true }]);
        window.db.setSync(T + '_groupeEtudiants', [
            { da: 'TEST349A', nom: 'Allard', prenom: 'Léa', groupe: '01', coursId, groupeCoursId: 'GC_349' },
            { da: 'TEST349B', nom: 'Bouchard', prenom: 'Tom', groupe: '01', coursId, groupeCoursId: 'GC_349' }
        ]);
        window.db.setSync(T + '_productions', [{ id: 'p349', titre: 'Portfolio', type: 'travail', ponderation: 100, grilleId: 'G349', echelleId: 'E349', groupeCoursId: 'GC_349' }]);
        window.db.setSync(T + '_grillesTemplates', [{ id: 'G349', nom: 'Grille témoin', type: 'holistique', criteres: [
            { id: 'c1', nom: 'Contenu', ponderation: 100, type: 'holistique' }] }]);
        window.db.setSync(T + '_echellesTemplates', [{ id: 'E349', nom: 'IDME témoin', niveaux: [
            { code: 'I', nom: 'Insuffisant', min: 0, max: 54, valeurCalcul: 40 },
            { code: 'M', nom: 'Maîtrisé', min: 55, max: 89, valeurCalcul: 80 },
            { code: 'E', nom: 'Étendu', min: 90, max: 100, valeurCalcul: 95 }] }]);
        // Allard : enregistrée, donc verrouillée. Bouchard : posée par l'enregistrement automatique, jamais enregistrée.
        window.db.setSync(T + '_evaluationsSauvegardees', [
            { ...commune, id: 'EVAL349A', etudiantDA: 'TEST349A', criteres: [{ critereId: 'c1', niveauSelectionne: 'M' }], noteFinale: 80,
                dateEvaluation: '2024-10-20T12:00:00.000Z', verrouillee: true },
            { ...commune, id: 'EVAL349B', etudiantDA: 'TEST349B', criteres: [{ critereId: 'c1', niveauSelectionne: 'I' }], noteFinale: 40,
                dateEvaluation: '2024-10-21T12:00:00.000Z', verrouillee: false }
        ]);
        window.trimestreActif = T;
        window.db.setSync('trimestreActif', T);
        window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: 'GC_349' });
        window.db.setSync('groupeCoursActif', { id: 'GC_349', trimestreId: T });
    }, T);
    return erreurs;
}

async function consulter(page, evalId, da, c1) {
    await page.evaluate(() => { window.afficherSection('evaluations'); window.afficherSousSection('evaluations-liste'); });
    await page.waitForFunction((id) => !!document.querySelector(`.eval-actions-select option[value="consulter|${id}"]`), evalId, { timeout: 10000 });
    await page.evaluate((id) => {
        const menu = document.querySelector(`.eval-actions-select option[value="consulter|${id}"]`).closest('select');
        menu.value = `consulter|${id}`;
        menu.dispatchEvent(new Event('change', { bubbles: true }));
    }, evalId);
    await page.waitForFunction(([da, c1]) => (document.getElementById('selectEtudiantEval') || {}).value === da
        && !!document.getElementById('eval_c1') && document.getElementById('eval_c1').value === c1, [da, c1], { timeout: 10000 });
    // Le verrou est posé à la toute fin du chargement, avec l'état du formulaire : on attend qu'il dise celui de
    // l'évaluation consultée, puis on lit. (Le cadenas de l'en-tête, qu'on attendait ici, est retiré le 2 nov. 2026.)
    await page.waitForFunction((id) => {
        const ec = window.evaluationEnCours;
        const b = document.getElementById('btnVerrouillerEvaluation');
        const e = (window.db.getSync(window.cle('evaluationsSauvegardees'), []) || []).find((x) => x.id === id);
        return !!ec && ec.idModification === id && !window._chargementsEvaluationEnCours && !!b.querySelector('img')
            && b.title === (e && e.verrouillee ? 'Déverrouiller l’évaluation' : 'Verrouiller l’évaluation');
    }, evalId, { timeout: 10000 });
}

const etat = (page) => page.evaluate(() => ({
    cadenasOuvert: /luciole\/deverrouille\.svg/.test(document.getElementById('btnVerrouillerEvaluation').innerHTML),
    enregistrerEteint: document.getElementById('btnVerrouillerEvaluation').disabled,
    bouton: document.getElementById('btnVerrouillerEvaluation').textContent.trim(),   // lot C (D1)
    niveauEteint: document.getElementById('eval_c1').disabled
}));

// Les champs relevés : des menus du panneau statique, la rétroaction, et le niveau du critère, dessiné en chemin.
const CHAMPS = ['selectProduction1', 'selectGrille1', 'selectEchelle1', 'remiseProduction1', 'statutIntegrite', 'retroactionFinale1', 'eval_c1'];

/** Le relevé commence dans la même tâche que le geste : une lecture par peinture et une toutes les 5 ms, jusqu'à la fin du chargement. */
async function consulterEnRelevant(page, evalId) {
    await page.evaluate(() => { window.afficherSection('evaluations'); window.afficherSousSection('evaluations-liste'); });
    await page.waitForFunction((id) => !!document.querySelector(`.eval-actions-select option[value="consulter|${id}"]`), evalId, { timeout: 10000 });
    await page.evaluate(([id, champs]) => {
        const images = [];
        const releve = window.__releve349 = { images, actif: true, ouvertureVue: false };
        // L'entrée dans `modifierEvaluation` laisse une marque qui RESTE : le drapeau lui-même retombe à la fin, et un
        // navigateur qui peint peu d'images (WebKit sans écran) pourrait ne jamais le voir levé.
        let drapeau = window._modifierEvaluationEnCours;
        Object.defineProperty(window, '_modifierEvaluationEnCours', {
            configurable: true,
            get() { return drapeau; },
            set(v) { drapeau = v; if (v === true) releve.ouvertureVue = true; }
        });
        const lire = () => {
            const image = {};
            champs.forEach((c) => { const el = document.getElementById(c); image[c] = !el ? 'absent' : el.disabled ? 'fige' : (el.getClientRects().length > 0 ? 'actif' : 'cache'); });
            image.ouverture = releve.ouvertureVue;
            images.push(image);
        };
        const relever = () => { if (!releve.actif) return; lire(); requestAnimationFrame(relever); };
        // Entre deux peintures aussi : toutes les 5 ms. Un champ né actif et refigé dans la même tâche n'est vu par
        // aucune des deux lectures, et c'est juste : le navigateur ne l'a jamais montré.
        releve.minuterie = setInterval(() => { if (releve.actif) lire(); else clearInterval(releve.minuterie); }, 5);
        const menu = document.querySelector(`.eval-actions-select option[value="consulter|${id}"]`).closest('select');
        menu.value = `consulter|${id}`;
        menu.dispatchEvent(new Event('change', { bubbles: true }));
        requestAnimationFrame(relever);
    }, [evalId, CHAMPS]);
    await page.waitForFunction((id) => {
        const ec = window.evaluationEnCours;
        const b = document.getElementById('btnVerrouillerEvaluation');
        // L'ouverture a commencé, puis elle a fini : avec une copie, `idModification` est déjà posé par le chargeur de la copie.
        return window.__releve349.ouvertureVue && window._modifierEvaluationEnCours !== true
            && !!ec && ec.idModification === id && !window._chargementsEvaluationEnCours && !!b && !!b.querySelector('img') && !!document.getElementById('eval_c1');
    }, evalId, { timeout: 10000 });
    // Deux images de plus, pour que la dernière peinture du chargement soit au relevé.
    return page.evaluate(() => new Promise((fin) => requestAnimationFrame(() => requestAnimationFrame(() => {
        window.__releve349.actif = false;
        clearInterval(window.__releve349.minuterie);
        fin(window.__releve349.images);
    }))));
}

/**
 * Les images à partir de l'entrée dans `modifierEvaluation`. Avant elle, la Liste attend 300 ms sur sa propre
 * minuterie (`consulterEvaluationDepuisListe`), formulaire de l'évaluation PRÉCÉDENTE à l'écran : hors du lot (#272).
 */
const depuisLOuverture = (images) => images.slice(Math.max(0, images.findIndex((image) => image.ouverture)));
/** Les champs qu'une image au moins montre modifiables (à l'écran et actifs). */
const champsActifs = (images) => [...new Set(images.flatMap((image) => Object.keys(image).filter((c) => image[c] === 'actif')))].sort();
const etatFinal = (page) => page.evaluate((champs) => Object.fromEntries(champs.map((c) => [c, document.getElementById(c).disabled ? 'fige' : 'actif'])), CHAMPS);
const tous = (etat) => Object.fromEntries(CHAMPS.map((c) => [c, etat]));

test('#349 · une évaluation verrouillée, ouverte en premier : aucune image ne montre un champ actif', async ({ page }) => {
    const erreurs = await monter(page);
    const images = await consulterEnRelevant(page, 'EVAL349A');
    expect(images.length, 'le relevé a vu des images').toBeGreaterThan(5);
    expect(images.some((image) => image.eval_c1 === 'fige'), 'le critère dessiné en chemin est au relevé').toBe(true);
    expect(images.some((image) => image.ouverture), 'le relevé a vu l\'ouverture en cours').toBe(true);
    // Ouverte en premier, le formulaire est caché pendant l'attente de la Liste : pas une image active, du geste à la fin.
    expect(champsActifs(images), 'aucun champ actif, du geste à la fin').toEqual([]);
    expect(await etatFinal(page)).toEqual(tous('fige'));
    expect(await etat(page)).toEqual({ cadenasOuvert: false, enregistrerEteint: false, bouton: 'Déverrouiller', niveauEteint: true });
    expect(await page.evaluate(() => document.getElementById('eval_c1').value), 'le niveau enregistré est bien chargé sous le verrou').toBe('M');
    expect(erreurs).toEqual([]);
});

test('#349 · d\'une verrouillée à une non verrouillée : le formulaire redevient modifiable, et l\'inverse le fige sans image active', async ({ page }) => {
    const erreurs = await monter(page);
    await consulterEnRelevant(page, 'EVAL349A');
    expect(await etatFinal(page)).toEqual(tous('fige'));

    await consulterEnRelevant(page, 'EVAL349B');
    expect(await etatFinal(page), 'la non verrouillée rend tous les champs').toEqual(tous('actif'));
    expect(await etat(page)).toEqual({ cadenasOuvert: true, enregistrerEteint: false, bouton: 'Verrouiller', niveauEteint: false });
    expect(await page.evaluate(() => document.getElementById('eval_c1').value)).toBe('I');

    const retour = await consulterEnRelevant(page, 'EVAL349A');
    expect(depuisLOuverture(retour).length, 'le relevé a vu l\'ouverture').toBeGreaterThan(5);
    expect(champsActifs(depuisLOuverture(retour)), 'de la non verrouillée à la verrouillée : figé dès l\'ouverture').toEqual([]);
    expect(await etatFinal(page)).toEqual(tous('fige'));
    expect(await page.evaluate(() => document.getElementById('eval_c1').value)).toBe('M');
    expect(erreurs).toEqual([]);
});

test('#349 · « Déverrouiller » garde son effet après l\'ouverture figée', async ({ page }) => {
    const erreurs = await monter(page);
    await consulterEnRelevant(page, 'EVAL349A');
    await page.evaluate(() => document.getElementById('btnVerrouillerEvaluation').click());
    await page.waitForFunction((T) => window.db.getSync(T + '_evaluationsSauvegardees', [])
        .some((e) => e.id === 'EVAL349A' && e.verrouillee === false), T, { timeout: 10000 }).catch(() => {});
    expect(await etatFinal(page), 'tous les champs reviennent').toEqual(tous('actif'));
    expect(await etat(page)).toEqual({ cadenasOuvert: true, enregistrerEteint: false, bouton: 'Verrouiller', niveauEteint: false });
    expect(erreurs).toEqual([]);
});

// AVEC UNE COPIE. La Liste ouvre d'abord le fichier et passe en mode Évaluer ; le chargeur de la copie
// (`preRemplirEvaluation`, puis `verifierEtChargerEvaluationExistante`) précède `modifierEvaluation` de 600 ms.
// Le gel est pris dès le chargeur de la copie et tient jusqu'à la fin, vue côte à côte comprise. WebKit refuse un Blob dans IndexedDB en contexte éphémère : `recupererBlob` est enveloppé
// pour rendre une image d'un pixel (recette de #868 et de #651).
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test('#349 · avec une copie (mode Évaluer) : figé du geste à la fin, et la copie non verrouillée suivante redevient modifiable', async ({ page }) => {
    const erreurs = await monter(page);
    await page.evaluate(({ png, T }) => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        const fichier = (lettre, nom) => ({
            id: 'FT349' + lettre, etudiantDA: 'TEST349' + lettre, productionId: 'p349', coursId: 'cours-349', groupeCoursId: 'GC_349',
            nomFichier: nom + '_TEST349' + lettre + '_Portfolio.png', typeMIME: 'image/png', tailleFichier: 70, nombrePages: 1,
            stockage: 'indexeddb', thumbnailDataUrl: '', dateImport: '2024-10-19T12:00:00.000Z', dateModification: '2024-10-19T12:00:00.000Z',
            source: 'import-local', importePar: 'single', statut: 'present'
        });
        window.db.setSync(T + '_fichiersTravaux', [fichier('A', 'ALLARD'), fichier('B', 'BOUCHARD')]);
        const evaluations = window.db.getSync(T + '_evaluationsSauvegardees', []);
        evaluations.forEach((e) => { e.fichierId = e.id === 'EVAL349A' ? 'FT349A' : 'FT349B'; });
        window.db.setSync(T + '_evaluationsSauvegardees', evaluations);
        const copie = new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: 'image/png' });
        const original = window.travauxStockage.recupererBlob;
        window.travauxStockage.recupererBlob = async function (id) { return /^FT349/.test(id) ? copie : original.apply(this, arguments); };
    }, { png: PNG, T });

    const images = await consulterEnRelevant(page, 'EVAL349A');
    expect(await page.evaluate(() => !!document.getElementById('travaux-palette-eval-droite')), 'le mode Évaluer est bien monté').toBe(true);
    expect(images.some((image) => image.ouverture), 'le relevé a vu l\'ouverture').toBe(true);
    expect(images.some((image) => image.eval_c1 === 'fige' && image.retroactionFinale1 === 'fige'), 'le formulaire figé est au relevé').toBe(true);
    // Le chargeur de la copie fige avant `modifierEvaluation` : pas une image active, du geste à la fin.
    expect(champsActifs(images), 'aucun champ actif, du geste à la fin').toEqual([]);
    expect(await etatFinal(page)).toEqual(tous('fige'));
    expect(await page.evaluate(() => document.getElementById('eval_c1').value)).toBe('M');

    // Puis la copie d'une évaluation NON verrouillée : le formulaire redevient modifiable, et le reste.
    await consulterEnRelevant(page, 'EVAL349B');
    expect(await etatFinal(page), 'la copie non verrouillée rend tous les champs').toEqual(tous('actif'));
    expect(await page.evaluate(() => document.getElementById('eval_c1').value)).toBe('I');
    // Des critères redessinés après coup (un changement de cartouche, par exemple) naissent actifs : plus aucun gel ne veille.
    await page.evaluate(() => window.afficherCriteresDepuisGrille('G349', 'E349'));
    expect(await page.evaluate(() => document.getElementById('eval_c1').disabled), 'aucun gel ne traîne').toBe(false);
    expect(erreurs).toEqual([]);
});
