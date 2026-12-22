import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racine, 'index.html');

// 29 nov. 2026 — LE CALCUL HYBRIDE UNIQUE, DANS L'APPLICATION RÉELLE : le bloc « Construction de la note » de la fiche.
// Maquette acceptée par Grégoire le 28 nov. (8 h 54) ; décisions 1, 2 et 4 du 29 nov. L'unitaire juge le calcul
// (banc d'équivalence, calcul-deux-blocs-reglages-neufs) et le module de la fiche (fiche-deux-blocs) ; ici, l'écran :
//   1 · ouvrir une pratique n'écrit rien ; une pratique d'avant le lot montre ce que sa note fait ;
//   2 · DÉCISION 4 : activer le second bloc écrit le rangement, sans rien écraser, et l'annonce nomme les productions ;
//   3 · la règle du bloc Sélection et la position d'une production changent la note du profil ;
//   4 · DÉCISIONS 1 et 2 : « Toutes » déjà créée affiche « ignorée » ; « selon la pondération » offert ou non.
// Noms fictifs.

const T = 'tdeuxblocs';
const DA = '1129701';
const GC = 'GC_DEUXBLOCS';
// Sans artefact : six travaux pondérés, numérotés dans l'ordre. Notes : 90, 60, 70, 80, 50, 100.
const TRAVAUX = [['P1', 'Analyse 1', 10], ['P2', 'Analyse 2', 10], ['P3', 'Analyse 3', 20], ['P4', 'Analyse 4', 20], ['P5', 'Dissertation', 10], ['P6', 'Exposé oral', 30]];
const NOTES = { P1: 90, P2: 60, P3: 70, P4: 80, P5: 50, P6: 100 };

async function poser(page, { configuration, categories = {}, productions = TRAVAUX }) {
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && typeof window.chargerPratiquePourModif === 'function'
        && typeof window.afficherProfilComplet === 'function' && !!window.FicheDeuxBlocs, null, { timeout: 20000 });
    await page.evaluate(({ T, DA, GC, productions, NOTES, configuration, categories }) => {
        if (window.backupReminder) window.backupReminder.desactiverRappels();   // le rappel de sauvegarde couvrirait la fiche
        // security-ok: fixtures littérales du banc, aucune source externe.
        const coursId = 'cours-deuxblocs';
        window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre fictif', annee: 2026, session: 'A', actif: true }]);
        window.db.setSync('cours', [{ id: coursId, codeCours: 'LIT101', titre: 'Cours fictif' }]);
        window.db.setSync(T + '_groupesCours', [{ id: GC, trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'p-banc', actif: true }]);
        window.db.setSync(T + '_groupeEtudiants', [{ da: DA, nom: 'Fictif', prenom: 'Élève', groupe: '01', coursId, groupeCoursId: GC }]);
        window.db.setSync(T + '_pratiquesConfigurables', [{ id: 'p-banc', nom: 'Pratique fictive', type: 'standards', calcul_note: { methode: 'conversion_niveaux' },
            dansBibliotheque: true, configuration }]);
        window.db.setSync(T + '_productions', productions.map(([id, titre, ponderation, type], i) => (
            { id, titre, description: titre, type: type || 'travail', numero: i + 1, groupeCoursId: GC, ponderation, categorie: categories[id] || null })));
        window.db.setSync(T + '_evaluationsSauvegardees', productions.filter(([id]) => NOTES[id] !== undefined).map(([id], i) => ({ id: 'E' + i, etudiantDA: DA, productionId: id,
            noteFinale: NOTES[id], niveauFinal: 'M', verrouillee: true, ponderationCouverte: 100, groupeCoursId: GC, coursId, statutRemise: 'evalue',
            statutIntegrite: 'recevable', criteres: [], dateEvaluation: '2026-11-20T12:00:00.000Z' })));
        window.trimestreActif = T;
        window.db.setSync('trimestreActif', T);
        window.db.setSync('infoCours', { id: coursId, codeCours: 'LIT101', groupe: '01', _groupeCoursId: GC });
        window.db.setSync('groupeCoursActif', { id: GC, trimestreId: T });
    }, { T, DA, GC, productions, NOTES, configuration, categories });
}

async function ouvrirPratique(page) {
    await page.evaluate(() => { window.afficherSection('conception'); window.afficherSousSection('conception-pratiques-notation'); });
    await expect(page.locator('#menuPratiques option[value="p-banc"]')).toHaveCount(1);
    await page.locator('#menuPratiques').selectOption('p-banc');
    await expect(page.locator('#mat-construction-note')).toBeVisible();
}

/** La note du cours que le calcul rend, lue sans quitter la fiche. */
const noteCalculee = (page) => page.evaluate((DA) => window.calculerDetailsNoteFinale(DA).noteFinale, DA);

const lirePratique = (page) => page.evaluate((T) => (window.db.getSync(T + '_pratiquesConfigurables', []) || [])[0].configuration, T);
const lireCategories = (page) => page.evaluate((T) => Object.fromEntries((window.db.getSync(T + '_productions', []) || []).map(p => [p.id, p.categorie])), T);

async function noteDuProfil(page) {
    await page.evaluate((DA) => { window.afficherSection('etudiants'); window.afficherProfilComplet(DA); }, DA);
    return page.locator('#contenuProfilEtudiant .note-finale-section .note-finale-total');
}

const QUATRE_MEILLEURES = { portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 2, minimumCompletion: 3 } };

test('1 · ouvrir la fiche n\'écrit rien, et une pratique « N meilleures » montre son bloc Sélection seul', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await poser(page, { configuration: QUATRE_MEILLEURES });
    const avant = JSON.stringify(await lirePratique(page));
    await ouvrirPratique(page);
    await expect(page.locator('#mat-bloc-selection-actif')).toBeChecked();
    await expect(page.locator('#mat-bloc-selection-actif')).toBeDisabled();          // le seul bloc utilisé ne se décoche pas
    await expect(page.locator('#mat-bloc-obligatoires-actif')).not.toBeChecked();
    await expect(page.locator('input[name="mat-selection-regle"][value="meilleurs"]')).toBeChecked();
    await expect(page.locator('#mat-selection-nombre')).toHaveValue('2');
    await expect(page.locator('#mat-selection-etat')).toHaveText('6 productions dans ce bloc. Chaque production retenue vaut 50\u00a0% de la note.');
    await expect(page.locator('#mat-note-en-clair p')).toHaveText(['Les 2 meilleures des 6 productions du bloc Sélection comptent pour toute la note.']);
    await expect(page.locator('#mat-blocs-total')).toBeHidden();
    expect(JSON.stringify(await lirePratique(page)), 'ouvrir la fiche a écrit dans la pratique').toBe(avant);
    expect(Object.values(await lireCategories(page)).every(c => c === null)).toBe(true);
    expect(erreurs).toEqual([]);
});

test('2 · DÉCISION 4 · activer le second bloc range dans la PRATIQUE, sans écrire les productions, et l\'annonce nomme les productions', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    // P5 porte « obligatoire » (un reste d'une version d'avant, que la pratique à un bloc ne lit pas) ; P6 est écartée de la pratique.
    await poser(page, { configuration: Object.assign({}, QUATRE_MEILLEURES, { productionsExclues: ['P6'] }), categories: { P5: 'obligatoire' } });
    // Avant : les 2 meilleures de P1 à P5 (90, 80) → 85.
    await expect(await noteDuProfil(page)).toHaveText(/^\s*85(,0)?\s%\s*$/);
    const productionsAvant = await lireCategories(page);

    await ouvrirPratique(page);
    // L'annonce est une notification passagère : on garde ce qu'elle a dit, pour ne pas dépendre du temps qu'elle reste à l'écran.
    await page.evaluate(() => {
        window.__annonces = [];
        const info = window.notifications.info.bind(window.notifications);
        window.notifications.info = (titre, detail) => { window.__annonces.push([titre, detail]); return info(titre, detail); };
    });
    await page.locator('#mat-bloc-obligatoires-actif').check();
    await page.waitForFunction((T) => (window.db.getSync(T + '_pratiquesConfigurables', []) || [])[0].configuration.categories?.actif === true, T);

    // 29 nov. 2026 (soir) : le rangement est écrit dans la pratique ; aucune production n'est écrite.
    expect(await lireCategories(page), 'le geste a écrit la catégorie d\'une production').toEqual(productionsAvant);
    await page.waitForFunction(() => window.__annonces.length > 0);
    const [titre, detail] = (await page.evaluate(() => window.__annonces))[0];
    expect(titre).toBe('Les deux blocs sont utilisés');
    expect(detail).toBe('5 productions rangées dans le bloc Sélection : «\u00a0Analyse 1\u00a0», «\u00a0Analyse 2\u00a0», «\u00a0Analyse 3\u00a0», «\u00a0Analyse 4\u00a0» et «\u00a0Dissertation\u00a0».');
    await expect(page.locator('body')).toContainText('Les deux blocs sont utilisés');   // et elle paraît à l'écran

    const liste = page.locator('#mat-rangement-liste');
    await expect(liste.locator('input[data-prod-id="P5"][value="selection"]')).toBeChecked();   // ce que la fiche montrait, pas le reste « obligatoire »
    await expect(liste.locator('input[data-prod-id="P6"][value="hors"]')).toBeChecked();
    await expect(page.locator('#mat-blocs-total')).toHaveText('Total des deux blocs : 100\u00a0%.');
    const config = await lirePratique(page);
    expect(config.categories).toEqual({ actif: true, selection: { nombreARetenir: 2, ponderation: 65, regle: 'meilleurs' },
        obligatoires: { ponderation: 35, repartition: 'egales', nonRemise: 'zero' },
        rangement: { P1: 'selection', P2: 'selection', P3: 'selection', P4: 'selection', P5: 'selection' } });
    // Après : la même note. Sélection (90 + 80) / 2 = 85 ; aucune production dans le bloc Obligatoires.
    await expect(await noteDuProfil(page)).toHaveText(/^\s*85(,0)?\s%\s*$/);
    expect(erreurs).toEqual([]);
});

test('3 · la règle du bloc Sélection et la position d\'une production changent la note du profil', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    const categories = { P1: 'selection', P2: 'selection', P3: 'selection', P4: 'selection', P5: 'obligatoire', P6: 'obligatoire' };
    await poser(page, { categories, configuration: { portfolio: { methodeSelection: 'hybride', nombreARetenir: 6, minimumCompletion: 3 },
        categories: { actif: true, selection: { nombreARetenir: 2, ponderation: 65 }, obligatoires: { ponderation: 35 } } } });
    // Meilleures : (90 + 80) / 2 = 85 ; Obligatoires (50 + 100) / 2 = 75 → 55,25 + 26,25 = 81,5.
    await expect(await noteDuProfil(page)).toHaveText(/^\s*81,5\s%\s*$/);

    await ouvrirPratique(page);
    await page.locator('input[name="mat-selection-regle"][value="recents"]').check();
    await page.waitForFunction((T) => (window.db.getSync(T + '_pratiquesConfigurables', []) || [])[0].configuration.categories?.selection?.regle === 'recents', T);
    await expect(page.locator('#mat-note-en-clair p').first()).toHaveText('Les 2 plus récentes des 4 productions du bloc Sélection comptent pour 65\u00a0%.');
    // Plus récentes : P4 (80) et P3 (70) → 75 ; 48,75 + 26,25 = 75.
    expect(await noteCalculee(page)).toBeCloseTo(75, 10);

    const productionsAvant = await lireCategories(page);
    await page.locator('#mat-rangement-liste input[data-prod-id="P5"][value="hors"]').check();
    // Le premier geste de rangement : la pratique reçoit une copie ENTIÈRE du rangement qu'elle lisait, P5 en moins.
    await page.waitForFunction((T) => {
        const r = (window.db.getSync(T + '_pratiquesConfigurables', []) || [])[0].configuration.categories.rangement;
        return !!r && !('P5' in r);
    }, T);
    expect((await lirePratique(page)).categories.rangement).toEqual({ P1: 'selection', P2: 'selection', P3: 'selection', P4: 'selection', P6: 'obligatoire' });
    expect(await lireCategories(page), 'le geste a écrit la catégorie d\'une production').toEqual(productionsAvant);
    await expect(page.locator('#mat-obligatoires-etat')).toHaveText('1 production dans ce bloc. Cette production vaut 35\u00a0% de la note.');
    // Obligatoires : 100 seul → 48,75 + 35 = 83,75.
    await expect(await noteDuProfil(page)).toHaveText(/^\s*83,8\s%\s*$/);
    expect(erreurs).toEqual([]);
});

test('4 · DÉCISIONS 1 et 2 · « Toutes » déjà créée affiche « ignorée » ; « selon la pondération » se choisit quand chaque production en porte une', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await poser(page, { configuration: { portfolio: { methodeSelection: 'tous', nombreARetenir: 4, minimumCompletion: 3 } } });
    const avant = JSON.stringify(await lirePratique(page));
    await ouvrirPratique(page);
    await expect(page.locator('#mat-bloc-obligatoires-actif')).toBeChecked();
    await expect(page.locator('input[name="mat-obligatoires-non-remise"][value="ignoree"]')).toBeChecked();
    await expect(page.locator('#mat-obligatoires-non-remise-phrase')).toHaveText('Une production non remise est ignorée, même une fois les notes finales cochées.');
    await expect(page.locator('#mat-note-en-clair p')).toHaveText(['Les 6 productions du bloc Obligatoires comptent pour toute la note, à parts égales.']);
    expect(JSON.stringify(await lirePratique(page))).toBe(avant);

    // Chaque production porte une pondération : « selon la pondération » est offert, sans phrase de refus.
    const ponderation = page.locator('input[name="mat-obligatoires-repartition"][value="ponderation"]');
    await expect(ponderation).toBeEnabled();
    await expect(page.locator('#mat-obligatoires-repartition-raison')).toBeHidden();
    await ponderation.check();
    // `?.` : avant le premier enregistrement, une ancienne « Toutes » ne porte aucun réglage des blocs ; l'attente doit patienter, pas lever.
    await page.waitForFunction((T) => (window.db.getSync(T + '_pratiquesConfigurables', []) || [])[0].configuration.categories?.obligatoires?.repartition === 'ponderation', T);
    const config = await lirePratique(page);
    expect(config.categories.obligatoires.nonRemise, 'changer la répartition a changé la non-remise d\'une ancienne pratique').toBe('ignoree');
    await expect(page.locator('#mat-note-en-clair p')).toHaveText(['Les 6 productions du bloc Obligatoires comptent pour toute la note, selon la pondération de chacune.']);
    // (90×10 + 60×10 + 70×20 + 80×20 + 50×10 + 100×30) / 100 = 80.
    await expect(await noteDuProfil(page)).toHaveText(/^\s*80(,0)?\s%\s*$/);
    expect(erreurs).toEqual([]);
});

test('5 · DÉCISION 2 · avec des artefacts, « selon la pondération » n\'est pas offert et la carte dit pourquoi', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    const artefacts = [1, 2, 3, 4].map(n => ['A' + n, 'Artefact ' + n, 0, 'artefact-portfolio']);
    await poser(page, { productions: artefacts, categories: { A1: 'selection', A2: 'selection', A3: 'obligatoire', A4: 'obligatoire' },
        configuration: { portfolio: { methodeSelection: 'hybride', nombreARetenir: 4, minimumCompletion: 3 },
            categories: { actif: true, selection: { nombreARetenir: 1, ponderation: 65 }, obligatoires: { ponderation: 35 } } } });
    await ouvrirPratique(page);
    await expect(page.locator('input[name="mat-obligatoires-repartition"][value="ponderation"]')).toBeDisabled();
    await expect(page.locator('#mat-obligatoires-repartition-raison')).toHaveText('Les productions du bloc Obligatoires comptent à parts égales, parce que ce bloc contient des artefacts. Un artefact fait partie d\'un portfolio, et c\'est le portfolio qui porte la pondération.');
    await expect(page.locator('input[name="mat-obligatoires-non-remise"][value="zero"]')).toBeChecked();
    await expect(page.locator('#mat-obligatoires-non-remise-phrase')).toHaveText('Une production non remise vaut 0 une fois les notes finales cochées.');
    expect(erreurs).toEqual([]);
});

test('6 · une production du bloc Obligatoires hors du portfolio : la fiche la signale, et l\'export du PDF prévient avant de produire', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    // Quatre artefacts et un examen marqué « obligatoire », qui ne fait pas partie du portfolio. Notes finales cochées.
    const productions = [1, 2, 3, 4].map(n => ['A' + n, 'Artefact ' + n, 0, 'artefact-portfolio']).concat([['X1', 'Examen', 20, 'examen']]);
    await poser(page, { productions, categories: { A1: 'selection', A2: 'selection', A3: 'obligatoire', A4: 'obligatoire', X1: 'obligatoire' },
        configuration: { notesFinales: true, portfolio: { methodeSelection: 'hybride', nombreARetenir: 4, minimumCompletion: 3 },
            categories: { actif: true, selection: { nombreARetenir: 1, ponderation: 65 }, obligatoires: { ponderation: 35 } } } });
    await ouvrirPratique(page);
    const ligne = page.locator('#mat-rangement-liste fieldset').filter({ hasText: 'Examen' });
    await expect(ligne.locator('.deux-blocs-rangement-alerte')).toHaveText('Cette production est dans le bloc Obligatoires, mais elle ne fait pas partie du portfolio. '
        + 'Une fois les notes finales cochées, elle compte pour 0, même évaluée. Pour que cette production ne compte plus pour 0, range-la « Hors de la note ».');
    await expect(page.locator('#mat-rangement-liste .deux-blocs-rangement-alerte')).toHaveCount(1);

    // L'export du PDF d'un·e élève : la fenêtre nomme la production, et « Annuler » ne produit rien.
    const reponse = page.evaluate((DA) => Promise.resolve(window.travauxExportPDF.exporterDossierComplet(DA, 'A1')).then(() => 'fini'), DA);
    const fenetre = page.locator('#overlay-ui-dialogue');
    await expect(fenetre).toContainText('Notes finales cochées');
    await expect(fenetre).toContainText('Les notes finales sont cochées, et 1 production du bloc Obligatoires ne fait pas partie du portfolio : «\u00a0Examen\u00a0». Dans le PDF, cette production comptera pour 0, même évaluée.');
    await expect(fenetre.getByRole('button', { name: 'Produire le PDF quand même' })).toBeVisible();
    await fenetre.getByRole('button', { name: 'Annuler' }).click();
    expect(await reponse).toBe('fini');
    await expect(fenetre).toHaveCount(0);

    // Le geste qui corrige : rangée « Hors de la note », la production n'est plus signalée, et l'export ne prévient plus.
    // Un clic, pas `check()` : rangée hors de la note, cette production quitte la liste (elle n'est pas au pool), et
    // `check()` attendrait de relire la case d'une ligne qui n'existe plus.
    await ligne.locator('input[value="hors"]').click();
    await expect(page.locator('#mat-rangement-liste .deux-blocs-rangement-alerte')).toHaveCount(0);
    expect(await page.evaluate((DA) => window.avertissementAvantLePdf(window.obligatoiresCompteesAZeroSansRaison(DA)), DA)).toBeNull();
    expect(erreurs).toEqual([]);
});


test('7 · une pratique venue d\'ailleurs, qui ne range aucune production du trimestre : la fiche le dit, puis se tait dès qu\'une production est rangée', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    // Le rangement de la pratique ne nomme que deux productions d'un autre trimestre.
    await poser(page, { configuration: { portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 2, minimumCompletion: 3 },
        categories: { actif: true, selection: { nombreARetenir: 2, ponderation: 65, regle: 'meilleurs' }, obligatoires: { ponderation: 35, repartition: 'egales', nonRemise: 'zero' },
            rangement: { 'AILLEURS-1': 'selection', 'AILLEURS-2': 'obligatoire' } } } });
    await ouvrirPratique(page);
    const alerte = page.locator('#mat-construction-alerte');
    await expect(alerte).toHaveText('Cette pratique ne range encore aucune production de ce trimestre. La note ne peut donc pas se calculer. Range tes productions dans « Où va chaque production ».');
    await expect(alerte).toBeVisible();

    await page.locator('#mat-rangement-liste input[data-prod-id="P1"][value="selection"]').click();
    await page.waitForFunction((T) => (window.db.getSync(T + '_pratiquesConfigurables', []) || [])[0].configuration.categories?.rangement?.P1 === 'selection', T);
    await expect(alerte).toHaveText('');
    await expect(alerte).toBeHidden();
    // Les deux productions absentes restent dans le rangement de la pratique : rien n'est effacé.
    expect((await lirePratique(page)).categories.rangement).toEqual({ 'AILLEURS-1': 'selection', 'AILLEURS-2': 'obligatoire', P1: 'selection' });
    expect(erreurs).toEqual([]);
});

test('8 · « Exporter pour Léa » sur un groupe : UNE fenêtre avant l\'export, qui compte les étudiant·es sans les nommer ; « Annuler » n\'exporte rien', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    const productions = [1, 2, 3, 4].map(n => ['A' + n, 'Artefact ' + n, 0, 'artefact-portfolio']);
    await poser(page, { productions, categories: { A1: 'selection', A2: 'selection', A3: 'obligatoire', A4: 'obligatoire' },
        configuration: { notesFinales: true, portfolio: { methodeSelection: 'hybride', nombreARetenir: 4, minimumCompletion: 3 },
            categories: { actif: true, selection: { nombreARetenir: 1, ponderation: 65 }, obligatoires: { ponderation: 35 } } } });
    // Trois élèves fictifs. « Artefact 3 » est évalué pour les trois ; « Artefact 4 » est remis sans être évalué pour deux des trois.
    const DAS = [DA, '1129702', '1129703'];
    await page.evaluate(({ T, GC, DAS }) => {
        const coursId = 'cours-deuxblocs';
        window.db.setSync(T + '_groupeEtudiants', DAS.map((da, i) => ({ da, nom: 'Fictif' + i, prenom: 'Élève', groupe: '01', coursId, groupeCoursId: GC })));
        const evaluee = (da, productionId, i) => ({ id: 'E-' + productionId + '-' + i, etudiantDA: da, productionId, noteFinale: 80, niveauFinal: 'M', verrouillee: true,
            ponderationCouverte: 100, groupeCoursId: GC, coursId, statutRemise: 'evalue', statutIntegrite: 'recevable', criteres: [], dateEvaluation: '2026-11-20T12:00:00.000Z' });
        const enCours = (da, i) => ({ id: 'B-A4-' + i, etudiantDA: da, productionId: 'A4', noteFinale: null, niveauFinal: null, verrouillee: false,
            groupeCoursId: GC, coursId, statutRemise: 'remis', statutIntegrite: 'recevable', criteres: [], dateEvaluation: '2026-11-21T12:00:00.000Z' });
        window.db.setSync(T + '_evaluationsSauvegardees', DAS.flatMap((da, i) => [evaluee(da, 'A1', i), evaluee(da, 'A3', i)])
            .concat([enCours(DAS[0], 0), enCours(DAS[1], 1), evaluee(DAS[2], 'A4', 2)]));
    }, { T, GC, DAS });
    expect(await page.evaluate((DAS) => DAS.map(da => window.obligatoiresCompteesAZeroSansRaison(da).pasEvaluees), DAS)).toEqual([['Artefact 4'], ['Artefact 4'], []]);

    const reponse = page.evaluate(() => Promise.resolve(window.travauxArchivage.lancerExportLea('A3', null, false)).then(() => 'fini'));
    const fenetre = page.locator('#overlay-ui-dialogue');
    await expect(fenetre).toContainText('Notes finales cochées');
    await expect(fenetre).toContainText('Les notes finales sont cochées, et la production « Artefact 4 » du bloc Obligatoires n\'est pas encore évaluée pour 2 étudiant·es. Dans leur PDF, cette production comptera pour 0.');
    await expect(fenetre).not.toContainText('Fictif');
    await expect(fenetre.getByRole('button', { name: 'Exporter quand même' })).toBeVisible();
    await expect(page.locator('#overlay-ui-dialogue')).toHaveCount(1);
    await fenetre.getByRole('button', { name: 'Annuler' }).click();
    expect(await reponse).toBe('fini');
    await expect(fenetre).toHaveCount(0);
    expect(erreurs).toEqual([]);
});
