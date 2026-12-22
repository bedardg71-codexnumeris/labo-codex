import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #1353 (17 déc. 2026) — LE NON-REMIS D'UNE CUMULATIVE SE RÈGLE DANS LA FICHE DE LA PRATIQUE (Conception › Pratiques),
// comme à l'assistant (#738). Consigne `plans de travail/CONSIGNE-2026-12-17-lots-1.279.md`, lot N, bancs attendus :
//   · une pratique sans règle écrite se lit « Il compte pour 0 », et rien n'est écrit tant qu'on n'y touche pas ;
//   · le choix « Il sort du calcul » s'écrit (`configuration.sortNonRemis`), se relit, et la note le suit ;
//   · l'assistant rouvert montre le choix fait dans la fiche ;
//   · hors de la cumulative, la fiche ne montre pas ce réglage et n'écrit rien.
// 1.280, LOT 3, MORCEAU 2 (17 déc. 2026 ; suite de la supposition S-N4 du lot N) : quand la pratique a déjà au moins une
// évaluation, changer la règle demande d'abord confirmation (texte M2, validé par Grégoire le 17 déc., 17 h 31) ;
// « Annuler » n'écrit rien et recoche la règle enregistrée ; sans évaluation, aucune question.
// Contre-épreuve du morceau 2 : sur main (51a4fe6f3, 1.279.0) aucune fenêtre ne s'ouvre et la règle s'écrit au clic :
// le premier essai rougit à « la fenêtre M2 », le troisième reste vert.
// ⚠ Cloud : jouée sous Chromium seulement ; le verdict WebKit se prend sur le Mac. Noms fictifs.

const T = 't1353';

const MONTER = `({ T }) => {
    const coursId = 'cours-1353';
    const niveaux = [{ code: 'I', nom: 'Incomplet', min: 0, max: 59, valeurCalcul: 40 }, { code: 'D', nom: 'en Développement', min: 60, max: 74, valeurCalcul: 60 },
        { code: 'M', nom: 'Maîtrisé', min: 75, max: 89, valeurCalcul: 80 }, { code: 'E', nom: 'Étendu', min: 90, max: 100, valeurCalcul: 95 }];
    // security-ok: fixtures littérales du banc, aucune source externe.
    window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre témoin', annee: 2026, session: 'A', actif: true }]);
    window.db.setSync('cours', [{ id: coursId, codeCours: 'FIC353', titre: 'Cours fictif' }]);
    window.db.setSync(T + '_pratiquesConfigurables', [   // security-ok: fixture littérale du banc
        { id: 'som-1353', nom: 'Cumulative témoin', type: 'sommative', dansBibliotheque: true,
            calcul_note: { methode: 'moyenne_ponderee' }, configuration: { approcheEvaluation: 'sommative' } },
        { id: 'spe-1353', nom: 'Spécifications témoin', type: 'specifications', dansBibliotheque: true,
            configuration: { approcheEvaluation: 'specifications' } }]);
    window.db.setSync(T + '_groupesCours', [{ id: 'GC1353', trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'som-1353', actif: true }]);
    window.db.setSync(T + '_groupeEtudiants', [{ da: '1353001', nom: 'Fictif', prenom: 'Élève', groupe: '01', coursId, groupeCoursId: 'GC1353' }]);   // security-ok: fixture littérale du banc
    window.db.setSync(T + '_productions', [   // security-ok: fixture littérale du banc
        { id: 'P1', titre: 'Dissertation fictive', type: 'travail', ponderation: 40, grilleId: 'G1353', echelleId: 'E1353', groupeCoursId: 'GC1353' },
        { id: 'P2', titre: 'Examen fictif', type: 'examen', ponderation: 60, grilleId: 'G1353', echelleId: 'E1353', groupeCoursId: 'GC1353' }]);
    window.db.setSync(T + '_grillesTemplates', [{ id: 'G1353', nom: 'Grille témoin', criteres: [{ id: 'c1', nom: 'Analyse', ponderation: 50 }, { id: 'c2', nom: 'Structure', ponderation: 50 }] }]);   // security-ok: fixture littérale du banc
    window.db.setSync(T + '_echellesTemplates', [{ id: 'E1353', nom: 'IDME', niveaux }]);   // security-ok: fixture littérale du banc
    const copie = (id, productionId, statutRemise, note) => ({
        id, etudiantDA: '1353001', productionId, groupeCoursId: 'GC1353', grilleId: 'G1353', echelleId: 'E1353',
        statutRemise, statutIntegrite: 'recevable', dateEvaluation: '2026-10-20T08:00:00.000Z', noteFinale: note, niveauFinal: note ? 'E' : 'I', verrouillee: true,
        ponderationCouverte: 100,
        criteres: statutRemise === 'evalue' ? [{ critereId: 'c1', critereNom: 'Analyse', niveauSelectionne: 'E', ponderation: 50, retroaction: '' },
                   { critereId: 'c2', critereNom: 'Structure', niveauSelectionne: 'E', ponderation: 50, retroaction: '' }] : [],
        retroactionFinale: '' });
    // Un travail NON REMIS (0) et un examen évalué (95) : « 0 » donne 57, « hors du calcul » donne 95.
    window.db.setSync(T + '_evaluationsSauvegardees', [copie('EV1', 'P1', 'non-remis', 0), copie('EV2', 'P2', 'evalue', 95)]);   // security-ok: fixture littérale du banc
    window.trimestreActif = T;
    window.db.setSync('trimestreActif', T);
    window.db.setSync('infoCours', { id: coursId, codeCours: 'FIC353', groupe: '01', _groupeCoursId: 'GC1353' });   // security-ok: fixture littérale du banc
    window.db.setSync('groupeCoursActif', { id: 'GC1353', trimestreId: T });
}`;

const enBase = (page, id) => page.evaluate(({ t, id }) => JSON.parse(JSON.stringify((window.db.getSync(t + '_pratiquesConfigurables', []) || []).find(p => p.id === id))), { t: T, id });
const noteP = (page) => page.evaluate((t) => { window.calculerEtStockerIndicesCP(); return window.db.getSync(t + '_indicesCP', {})['1353001'].actuel.P; }, T);

async function monter(page) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && typeof window.ouvrirReglagesPratique === 'function'
        && typeof window.calculerEtStockerIndicesCP === 'function' && typeof window.ouvrirWizardV2 === 'function', null, { timeout: 20000 });
    // Le rappel de sauvegarde s'ouvre 1,5 s après le chargement et couvre l'écran : reporté avant qu'il ne parte.
    await page.evaluate(() => window.backupReminder && window.backupReminder.definirProchainRappel(30));
    await page.evaluate('(' + MONTER + ')(' + JSON.stringify({ T }) + ')');
}

/** Ouvre la fiche d'une pratique (Conception › Pratiques de notation) et attend qu'elle montre son nom. */
async function ouvrirFiche(page, id, nom) {
    await page.evaluate((id) => window.ouvrirReglagesPratique(id), id);
    await page.waitForFunction((nom) => {
        const champ = document.getElementById('mat-pratique-nom');
        return !!champ && champ.offsetParent !== null && champ.value === nom;
    }, nom, { timeout: 15000 });
    await page.evaluate(() => { document.getElementById('overlay-backup-reminder')?.remove(); document.getElementById('transition-bandeau')?.remove(); });
}

/** Ce que la fiche montre du réglage : visible, coché. */
const lu = (page) => page.evaluate(() => {
    const g = document.getElementById('mat-sort-non-remis');
    if (!g) return null;
    return { visible: g.offsetParent !== null,
        zero: document.getElementById('mat-sort-non-remis-zero').checked,
        ecarter: document.getElementById('mat-sort-non-remis-ecarter').checked };
});

const M2 = { titre: 'Un travail non remis', message: 'Changer cette règle recalcule la note des élèves qui ont un travail non remis.', boutons: ['Annuler', 'Changer'] };

/** La fenêtre de confirmation ouverte (titre, message, boutons), ou null. */
const fenetre = (page) => page.evaluate(() => {
    const o = document.getElementById('overlay-ui-dialogue');
    if (!o) return null;
    return { titre: o.querySelector('#ui-dialogue-titre').textContent, message: o.querySelector('.modal-section p').textContent,
        boutons: [...o.querySelectorAll('.modal-actions button')].map((b) => b.textContent.trim()) };
});
async function repondre(page, texte) {
    await expect.poll(() => fenetre(page), 'la fenêtre M2').toEqual(M2);
    await page.evaluate((texte) => [...document.querySelectorAll('#overlay-ui-dialogue .modal-actions button')].find((b) => b.textContent.trim() === texte).click(), texte);
    await expect.poll(() => fenetre(page)).toBeNull();
}

const attendreRegle = (page, id, regle) => page.waitForFunction(({ t, id, regle }) =>
    (((window.db.getSync(t + '_pratiquesConfigurables', []) || []).find(p => p.id === id) || {}).configuration || {}).sortNonRemis === regle,
    { t: T, id, regle }, { timeout: 15000 });

test('cumulative sans règle : lue « Il compte pour 0 », rien écrit ; « Il sort du calcul » s\'écrit, se relit, la note suit ; l\'assistant le montre', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('dialog', (d) => { erreurs.push('DIALOGUE : ' + d.message()); d.dismiss().catch(() => {}); });
    await monter(page);
    expect(await noteP(page), 'sans règle écrite, le non-remis compte pour 0 : (0 × 40 + 95 × 60) / 100').toBe(57);

    await ouvrirFiche(page, 'som-1353', 'Cumulative témoin');
    expect(await lu(page), 'cumulative sans règle écrite : lue « Il compte pour 0 »').toEqual({ visible: true, zero: true, ecarter: false });

    // Un AUTRE champ s'enregistre : la règle lue ne s'écrit pas (la lecture n'est pas une écriture).
    await page.click('#mat-notes-finales');
    await page.waitForFunction((t) => ((window.db.getSync(t + '_pratiquesConfigurables', []) || []).find(p => p.id === 'som-1353') || {}).configuration?.notesFinales === true, T, { timeout: 15000 });
    expect((await enBase(page, 'som-1353')).configuration).not.toHaveProperty('sortNonRemis');

    // 1.280, lot 3 : la pratique a des évaluations, le geste demande d'abord confirmation. « Annuler » n'écrit rien,
    // recoche la règle que le calcul lit, et la note ne bouge pas.
    await page.click('#mat-sort-non-remis-ecarter');
    await repondre(page, 'Annuler');
    expect(await lu(page), '« Annuler » recoche la règle enregistrée').toEqual({ visible: true, zero: true, ecarter: false });
    expect((await enBase(page, 'som-1353')).configuration).not.toHaveProperty('sortNonRemis');
    expect(await noteP(page)).toBe(57);
    // Un autre champ après un « Annuler » : aucune question, et la règle refusée ne s'écrit pas en passant.
    await page.click('#mat-notes-finales');
    await page.waitForFunction((t) => ((window.db.getSync(t + '_pratiquesConfigurables', []) || []).find(p => p.id === 'som-1353') || {}).configuration?.notesFinales === false, T, { timeout: 15000 });
    expect(await fenetre(page)).toBeNull();
    expect((await enBase(page, 'som-1353')).configuration).not.toHaveProperty('sortNonRemis');
    await page.click('#mat-notes-finales');
    await page.waitForFunction((t) => ((window.db.getSync(t + '_pratiquesConfigurables', []) || []).find(p => p.id === 'som-1353') || {}).configuration?.notesFinales === true, T, { timeout: 15000 });

    // Le geste, confirmé : « Il sort du calcul » s'écrit dans la configuration que le calcul lit.
    await page.click('#mat-sort-non-remis-ecarter');
    await repondre(page, 'Changer');
    await attendreRegle(page, 'som-1353', 'ecarter');
    expect(await noteP(page), 'le non-remis sort du calcul : il reste l\'examen').toBe(95);

    // Un autre champ ensuite : la règle écrite reste telle quelle, sans nouvelle question.
    await page.click('#mat-notes-finales');
    await page.waitForFunction((t) => ((window.db.getSync(t + '_pratiquesConfigurables', []) || []).find(p => p.id === 'som-1353') || {}).configuration?.notesFinales === false, T, { timeout: 15000 });
    expect((await enBase(page, 'som-1353')).configuration.sortNonRemis).toBe('ecarter');
    expect(await fenetre(page)).toBeNull();

    // Relue : la fiche d'une autre pratique, puis de nouveau celle-ci.
    await ouvrirFiche(page, 'spe-1353', 'Spécifications témoin');
    await ouvrirFiche(page, 'som-1353', 'Cumulative témoin');
    expect(await lu(page), 'rouverte : le choix écrit est coché').toEqual({ visible: true, zero: false, ecarter: true });

    // L'assistant rouvert sur cette pratique montre le choix de la fiche à son étape « Un travail non remis ».
    const assistant = await page.evaluate(() => {
        window.ouvrirWizardV2(true, 'som-1353');
        const reponse = window.wizardState.reponses.sortNonRemis;
        window.afficherEtapeWizardV2('non-remis-cumulative');
        const coche = document.querySelector('#modalWizardPratiqueV2 input[name="sortNonRemis"]:checked');
        const titre = [...document.querySelectorAll('#modalWizardPratiqueV2 .wizard-v2-card-title')].map((e) => e.textContent.trim());
        return { reponse, coche: coche ? coche.value : null, titre };
    });
    expect(assistant).toEqual({ reponse: 'ecarter', coche: 'ecarter', titre: ['Il compte pour 0', 'Il sort du calcul'] });
    await page.evaluate(() => window.fermerWizardV2());

    // Retour à « Il compte pour 0 » : écrit lui aussi (un choix fait reste un choix), la note revient.
    await page.click('#mat-sort-non-remis-zero');
    await repondre(page, 'Changer');
    await attendreRegle(page, 'som-1353', 'zero');
    expect(await noteP(page)).toBe(57);
    expect(erreurs).toEqual([]);
});

test('hors de la cumulative : le réglage n\'est pas montré ; quitter la cumulative le cache et n\'écrit rien', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('dialog', (d) => { erreurs.push('DIALOGUE : ' + d.message()); d.dismiss().catch(() => {}); });
    await monter(page);

    await ouvrirFiche(page, 'spe-1353', 'Spécifications témoin');
    expect((await lu(page)).visible, 'une pratique par spécifications n\'a pas cette règle').toBe(false);
    await page.click('#mat-notes-finales');
    await page.waitForFunction((t) => ((window.db.getSync(t + '_pratiquesConfigurables', []) || []).find(p => p.id === 'spe-1353') || {}).configuration?.notesFinales === true, T, { timeout: 15000 });
    expect((await enBase(page, 'spe-1353')).configuration).not.toHaveProperty('sortNonRemis');

    // La cumulative passe par spécifications au menu : le réglage se cache, rien ne s'écrit ; revenue, il se relit « 0 ».
    await ouvrirFiche(page, 'som-1353', 'Cumulative témoin');
    expect((await lu(page)).visible).toBe(true);
    await page.selectOption('#mat-pratique-type', 'specifications');
    await page.waitForFunction((t) => ((window.db.getSync(t + '_pratiquesConfigurables', []) || []).find(p => p.id === 'som-1353') || {}).type === 'specifications', T, { timeout: 15000 });
    await expect.poll(async () => (await lu(page)).visible).toBe(false);
    expect((await enBase(page, 'som-1353')).configuration).not.toHaveProperty('sortNonRemis');
    await page.selectOption('#mat-pratique-type', 'sommative');
    await page.waitForFunction((t) => ((window.db.getSync(t + '_pratiquesConfigurables', []) || []).find(p => p.id === 'som-1353') || {}).type === 'sommative', T, { timeout: 15000 });
    await expect.poll(async () => lu(page)).toEqual({ visible: true, zero: true, ecarter: false });
    expect((await enBase(page, 'som-1353')).configuration).not.toHaveProperty('sortNonRemis');
    expect(erreurs).toEqual([]);
});

test('1.280, lot 3 : sans aucune évaluation, la règle se change sans question', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('dialog', (d) => { erreurs.push('DIALOGUE : ' + d.message()); d.dismiss().catch(() => {}); });
    await monter(page);
    await page.evaluate((t) => window.db.setSync(t + '_evaluationsSauvegardees', []), T);   // security-ok: fixture littérale du banc

    await ouvrirFiche(page, 'som-1353', 'Cumulative témoin');
    await page.click('#mat-sort-non-remis-ecarter');
    await attendreRegle(page, 'som-1353', 'ecarter');
    expect(await fenetre(page), 'aucune note n\'existe : aucune question').toBeNull();
    await page.click('#mat-sort-non-remis-zero');
    await attendreRegle(page, 'som-1353', 'zero');
    expect(await fenetre(page)).toBeNull();
    expect(erreurs).toEqual([]);
});
