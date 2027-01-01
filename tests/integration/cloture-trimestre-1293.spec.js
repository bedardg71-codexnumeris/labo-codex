import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// 1.293, lot D (23 déc. 2026) — LE GESTE DE CLÔTURE EN TROIS ÉTAPES, DANS LE NAVIGATEUR
// =======================================================================
//
// « Clore » (bibliothèque des trimestres) ouvre la fenêtre de `js/cloture-trimestre.js`. La logique
// est jugée par tests/unit/cloture-trimestre.test.js ; ce banc juge le GESTE, sur la vraie page, la
// vraie base et le vrai `archiverTrimestre`, avec DEUX trimestres aux élèves différents : a2031 (celui
// qu'on clôt, quitté) et h2032 (l'actif). Le fichier téléchargé est relu octet pour octet.
// Tous les noms sont inventés.

const CLOS = 'a2031';
const ACTIF = 'h2032';
const PSEUDO = 'Harfang du Nord';
const ELEVES_CLOS = [
    { id: 1, da: '2031001', prenom: 'Rose', nom: 'Latulipe', groupe: '00001', sa: 'Oui', caf: '' },
    { id: 2, da: '2031002', prenom: 'Éloïse', nom: 'Tremblay', groupe: '00001', sa: '', caf: 'Oui' },
    { id: 3, da: '2031003', prenom: 'Marc-Antoine', nom: 'Roy', groupe: '00002', sa: '', caf: '' }
];
const ELEVES_ACTIFS = [
    { id: 11, da: '2032011', prenom: 'Florence', nom: 'Gauthier', groupe: '00001', sa: 'Oui', caf: 'Oui' },
    { id: 12, da: '2032012', prenom: 'Xavier', nom: 'Pelletier', groupe: '00001', sa: '', caf: '' }
];

async function ouvrirSurDeuxTrimestres(page) {
    page.setDefaultTimeout(15000);
    await page.setViewportSize({ width: 820, height: 1180 });   // iPad en portrait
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
    await page.evaluate(async ({ CLOS, ACTIF, ELEVES_CLOS, ELEVES_ACTIFS }) => {
        const poser = async (k, v) => { await db.set(k, v); };
        await poser('trimestres', [
            { id: ACTIF, nom: 'Hiver 2032', actif: true },
            { id: CLOS, nom: 'Automne 2031' }
        ]);
        await poser('trimestreActif', ACTIF);
        await poser('cours', [{ id: 'C1', codeCours: '601-101-MQ', nomCours: 'Écriture et littérature' }]);
        await poser('profilEnseignant', { prenom: 'Camille', nom: 'Bergeron', institution: 'Cégep des Érables' });
        await poser(CLOS + '_groupesCours', [
            { id: 'GC_A1', coursId: 'C1', groupeNum: '00001', nom: 'A2031-601-101-MQ-00001' },
            { id: 'GC_A2', coursId: 'C1', groupeNum: '00002', nom: 'A2031-601-101-MQ-00002' }
        ]);
        await poser(CLOS + '_groupeEtudiants', ELEVES_CLOS);
        await poser(CLOS + '_productions', [{ id: 'P1', titre: 'Analyse', type: 'sommative', ponderation: 20 }]);
        await poser(CLOS + '_evaluationsSauvegardees', [
            { id: 'EV1', etudiantDA: '2031001', etudiantNom: 'Rose Latulipe', productionId: 'P1', noteFinale: 71, niveauFinal: 'D', criteres: [], retroactionFinale: 'Rose, la rose de Ronsard est bien lue.' },
            { id: 'EV2', etudiantDA: '2031003', etudiantNom: 'Marc-Antoine Roy', productionId: 'P1', noteFinale: 88, niveauFinal: 'M', criteres: [], retroactionFinale: 'Très bien.' }
        ]);
        await poser(CLOS + '_indicesCP', { '2031001': { actuel: { C: 80, P: 71 } }, '2031003': { actuel: { C: 100, P: 88 } } });
        await poser(ACTIF + '_groupesCours', [{ id: 'GC_H1', coursId: 'C1', groupeNum: '00001', nom: 'H2032-601-101-MQ-00001' }]);
        await poser(ACTIF + '_groupeEtudiants', ELEVES_ACTIFS);
        await poser(ACTIF + '_productions', [{ id: 'P9', titre: 'Dissertation', type: 'sommative', ponderation: 30 }]);
        await poser(ACTIF + '_evaluationsSauvegardees', [
            { id: 'EV9', etudiantDA: '2032011', etudiantNom: 'Florence Gauthier', productionId: 'P9', noteFinale: 93, niveauFinal: 'E', criteres: [], retroactionFinale: 'TEMOIN_DE_L_ACTIF' }
        ]);
    }, { CLOS, ACTIF, ELEVES_CLOS, ELEVES_ACTIFS });
    await page.evaluate(() => ouvrirBibliothequeTrimestreV2());
    await expect(page.locator('#modalBibliothequeTrimestres')).toBeVisible();
    // Le geste part du bouton de la bibliothèque (le menu ⋮ le porte) : le même câblage que la personne.
    await page.locator('#modalBibliothequeTrimestres [data-action="confirmerArchivage"][data-param="' + CLOS + '"]').dispatchEvent('click');
    const fenetre = page.locator('#overlay-cloture-trimestre');
    await expect(fenetre).toBeVisible();
    return fenetre;
}

const etatEnBase = (page) => page.evaluate(({ CLOS, ACTIF }) => ({
    clos: db.getSync(CLOS + '_groupeEtudiants', []).map((f) => [f.da, f.sa, f.caf]),
    actif: db.getSync(ACTIF + '_groupeEtudiants', []).map((f) => [f.da, f.sa, f.caf]),
    archive: !!(db.getSync('trimestres', []).find((t) => t.id === CLOS) || {}).archive,
    pseudonyme: db.getSync('pseudonymeCodexData', null)
}), { CLOS, ACTIF });

const fiches = (liste) => liste.map((f) => [f.da, f.sa, f.caf]);

test.describe('1.293 lot D — clore un trimestre en trois étapes', () => {
    test('⭐ garder le fichier, clore : le fichier vient du trimestre clos, les fiches et l\'actif ne sont pas touchés', async ({ page }) => {
        const fenetre = await ouvrirSurDeuxTrimestres(page);
        const clore = fenetre.locator('[data-cloture="clore"]');

        // À l'ouverture : rien n'est décidé, « Clore » attend l'étape 1. 1.322 (1er janv. 2027, décision du 28 déc.) :
        // « Clore » n'efface plus les services adaptés ni la mesure d'aide ; l'étape qui le disait est retirée.
        await expect(fenetre.locator('#cloture-titre')).toHaveText('Clore le trimestre « Automne 2031 »');
        await expect(clore).toBeDisabled();
        await expect(fenetre.locator('input[type="checkbox"]')).toHaveCount(0);
        await expect(fenetre.locator('[data-cloture-note="efface-d-office"]')).toHaveCount(0);
        await expect(fenetre.locator('[data-cloture-note="sans-fichier"]')).toHaveCount(0);
        await expect(fenetre.locator('[data-etape="2"]')).toHaveCount(0);
        await expect(fenetre).not.toContainText('effacés');
        await expect(fenetre.locator('[data-cloture-note="attente-fichier"]')).toBeHidden();

        // 24 déc. 2026 — ÉTAPE 1 : les notes livrées dans Léa. La liste part de la note calculée gardée ; rien d'autre
        // ne s'offre tant qu'elle n'est pas confirmée.
        const champ = (da) => fenetre.locator('input[data-cloture-note-da="' + da + '"]');
        await expect(fenetre.locator('.cloture-note-ligne')).toHaveCount(3);
        await expect(champ('2031001')).toHaveValue('71');
        await expect(champ('2031002')).toHaveValue('');
        await expect(champ('2031003')).toHaveValue('88');
        await expect(fenetre.locator('.cloture-note-ligne').first()).toContainText('Rose Latulipe');
        await expect(fenetre.locator('.cloture-note-ligne').first()).toContainText('Calculée : 71');
        await expect(fenetre.locator('#cloture-pseudonyme')).toBeHidden();
        // Une saisie qui n'est pas une note : refusée en mots, rien n'est écrit.
        await champ('2031001').fill('soixante');
        await fenetre.locator('[data-cloture="confirmer-notes"]').click();
        await expect(fenetre.locator('[data-etape="notes"] .cloture-avis')).toContainText('Rose Latulipe : écris une note de 0 à 100');
        // Rose : 72,5 livrée dans Léa (la calculée dit 71). Éloïse : aucune note. Marc-Antoine : confirmé à 88.
        await champ('2031001').fill('72,5');
        await page.screenshot({ path: test.info().outputPath('cloture-notes.png'), fullPage: false });
        await fenetre.locator('[data-cloture="confirmer-notes"]').click();
        await expect(fenetre.locator('[data-cloture-note="notes-confirmees"]')).toHaveText('Notes confirmées : 3 élèves, dont 1 note fixée par toi et 1 sans note.');
        // La note corrigée EST la note retenue (une seule note officielle) ; la liste, elle, attend « Clore ».
        expect(await page.evaluate((CLOS) => [db.getSync(CLOS + '_notesRetenues', null), db.getSync(CLOS + '_notesLivrees', null)], CLOS))
            .toEqual([{ '2031001': expect.objectContaining({ note: 72.5, calculeeAuMoment: 71 }) }, null]);
        await expect(fenetre.locator('#cloture-pseudonyme')).toBeFocused();

        // Sans pseudonyme : refusé, en mots.
        await fenetre.locator('[data-cloture="preparer"]').click();
        await expect(fenetre.locator('.cloture-refus')).toHaveText('Écris un pseudonyme d\'au moins deux lettres.');

        // Un pseudonyme qui porte le nom de l'enseignante : refusé.
        await fenetre.locator('#cloture-pseudonyme').fill('Camille B.');
        await fenetre.locator('[data-cloture="preparer"]').click();
        await expect(fenetre.locator('.cloture-refus')).toContainText('Ce pseudonyme porte un nom du trimestre');

        // 24 déc. 2026 : une copie annotée d'Éloïse, avec un vrai tampon de la palette et un code posé.
        const tamponPose = await page.evaluate(async (CLOS) => {
            const tampon = travauxOutils.obtenirAutocollants().find((a) => a.categorie !== 'jeton');
            await db.set(CLOS + '_fichiersTravaux', [{ id: 'FT_1', etudiantDA: '2031002', productionId: 'P1', nomFichier: 'Tremblay_Eloise.pdf', groupeCoursId: 'GC_A1' }]);
            await db.set(CLOS + '_annotationsTravaux', [{
                id: 'ANN_1', fichierId: 'FT_1', etudiantDA: '2031002', productionId: 'P1',
                pages: { 0: { strokes: [], shapes: [{ id: 'S1', type: 'errfr_1', x: 0.1, y: 0.1 }], textAnnotations: [], stickers: [{ id: 'STK_1', autocollantId: tampon.id, x: 0.5, y: 0.5 }] } }
            }]);
            return { id: tampon.id, nom: tampon.nom };
        }, CLOS);

        await fenetre.locator('#cloture-pseudonyme').fill(PSEUDO);
        await fenetre.locator('[data-cloture="preparer"]').click();
        await expect(fenetre.locator('.cloture-bilan')).toHaveText('Fichier prêt : 3 élèves, 2 groupes.');
        await expect(clore).toBeDisabled();   // préparé n'est pas enregistré

        // Les passages douteux : « Rose » (un nom, aussi un mot) et « rose » (la fleur).
        const passages = fenetre.locator('.cloture-passage');
        await expect(passages).toHaveCount(2);
        await expect(fenetre.locator('.cloture-passages-titre')).toHaveText('2 passages à relire');
        await page.screenshot({ path: test.info().outputPath('cloture-relecture.png'), fullPage: false });
        // La fleur reste, le prénom part.
        const laFleur = passages.filter({ has: page.locator('mark', { hasText: /^rose$/ }) }).locator('select');
        const lePrenom = passages.filter({ has: page.locator('mark', { hasText: /^Rose$/ }) }).locator('select');
        await laFleur.selectOption('original');
        await lePrenom.selectOption('remplace');

        const telechargement = page.waitForEvent('download');
        await fenetre.locator('[data-cloture="enregistrer"]').click();
        const fichier = await telechargement;
        expect(fichier.suggestedFilename()).toMatch(/^codex-data-anonyme-a2031-\d{4}-\d{2}-\d{2}\.json$/);
        const chemin = test.info().outputPath('codex-data-anonyme.json');
        await fichier.saveAs(chemin);

        // L'application ne sait pas si le téléchargement a fini : la personne le dit.
        const dialogue = page.locator('#overlay-ui-dialogue');
        await expect(dialogue).toContainText('Téléchargement lancé');
        expect((await etatEnBase(page)).pseudonyme).toBe(null);   // rien n'est gardé avant « Il y est »
        await dialogue.locator('button', { hasText: 'Il y est' }).click();
        await expect(fenetre.locator('.cloture-etat')).toContainText('Fichier enregistré : codex-data-anonyme-a2031-');
        await expect(clore).toBeEnabled();

        // Rien n'est encore écrit dans les fiches ni au registre.
        let etat = await etatEnBase(page);
        expect(etat.clos).toEqual(fiches(ELEVES_CLOS));
        expect(etat.archive).toBe(false);
        expect(etat.pseudonyme).toBe(PSEUDO);

        await clore.click();
        await expect(fenetre).toHaveCount(0);
        etat = await etatEnBase(page);
        expect(etat.archive).toBe(true);
        expect(etat.clos, '1.322 : les fiches gardent services adaptés et mesure d\'aide').toEqual(fiches(ELEVES_CLOS));
        expect(etat.actif).toEqual(fiches(ELEVES_ACTIFS));   // l'actif garde ses services adaptés
        // « Clore » a rangé la liste des notes livrées.
        expect(await page.evaluate((CLOS) => db.getSync(CLOS + '_notesLivrees', null), CLOS)).toEqual({
            '2031001': { note: 72.5, retenue: true }, '2031002': { note: null, retenue: false }, '2031003': { note: 88, retenue: false }
        });
        // Le fichier enregistré est noté au registre : la clôture définitive le rappellera au lieu d'en refaire un.
        const note = await page.evaluate((id) => db.getSync('trimestres', []).find((t) => t.id === id).codexDataAnonyme, CLOS);
        expect(note.nom).toBe(fichier.suggestedFilename());

        // Le fichier, relu : trois élèves du trimestre clos, aucun DA, aucun nom, rien de l'actif.
        const json = fs.readFileSync(chemin, 'utf8');
        const doc = JSON.parse(json);
        expect(doc.format).toBe('codex-data');
        expect(doc.metadata.anonymise).toBe(true);
        expect(doc.metadata.auteur).toBe(PSEUDO);
        const elevesDuFichier = Object.values(doc.groupes).flatMap((g) => g[CLOS + '_groupeEtudiants'] || []);
        expect(elevesDuFichier).toHaveLength(3);
        expect(elevesDuFichier.filter((f) => f.sa === 'Oui')).toHaveLength(1);   // le fichier garde les services adaptés
        expect(elevesDuFichier.filter((f) => f.caf === 'Oui')).toHaveLength(1);
        [...ELEVES_CLOS, ...ELEVES_ACTIFS].forEach((e) => {
            expect(json, e.da).not.toContain(e.da);
            expect(json, e.nom).not.toContain(e.nom);
        });
        ['Camille', 'Bergeron', 'Érables', 'TEMOIN_DE_L_ACTIF', ACTIF + '_'].forEach((mot) => expect(json, mot).not.toContain(mot));
        // La relecture a porté : la fleur est restée, le prénom est parti.
        expect(json).toContain('la rose de Ronsard');
        expect(json).not.toMatch(/"Rose[ ,]/);
        // Les notes enregistrées du trimestre clos, pas celles de l'actif.
        expect(json).toContain('"noteFinale": 71');
        expect(json).not.toContain('"noteFinale": 93');
        // 24 déc. 2026 — la mémoire de la pratique, lue par les VRAIS lecteurs de l'application : la fiche du cours,
        // la palette de tampons au complet, les codes, les seuils ; et, sur la copie, le tampon et le code avec leurs mots.
        expect(doc.bibliotheques.cours).toEqual([{ id: 'C1', codeCours: '601-101-MQ', nomCours: 'Écriture et littérature' }]);
        expect(doc.bibliotheques.tampons.length).toBeGreaterThan(10);
        expect(doc.bibliotheques.tampons.every((t) => typeof t.nom === 'string' && t.nom !== '' && !('image' in t))).toBe(true);
        expect(doc.bibliotheques.codes.length).toBeGreaterThan(0);
        expect(doc.bibliotheques.codes[0]).toMatchObject({ id: 'errfr_1', numero: '1' });
        expect(typeof doc.bibliotheques.seuilsInterpretation).toBe('object');
        // Les notes livrées y sont, par élève, sans DA.
        const livrees = Object.values(doc.groupes).flatMap((g) => Object.values(g[CLOS + '_notesLivrees'] || {}));
        expect(livrees).toHaveLength(3);
        expect(livrees).toEqual(expect.arrayContaining([{ note: 72.5, retenue: true }, { note: null, retenue: false }, { note: 88, retenue: false }]));
        const annotations = Object.values(doc.groupes).flatMap((g) => g[CLOS + '_annotationsTravaux'] || []);
        expect(annotations).toHaveLength(1);
        expect(annotations[0].pages['0'].tampons[0]).toMatchObject({ autocollantId: tamponPose.id });
        expect(typeof annotations[0].pages['0'].tampons[0].nom).toBe('string');
        expect(annotations[0].pages['0'].codes[0]).toMatchObject({ id: 'errfr_1', numero: '1' });
        expect(annotations[0].pages['0'].codes[0].nom.length).toBeGreaterThan(0);
        expect(json).not.toContain('FT_1');

        // Le vrai lecteur des codex data reconnaît l'empreinte.
        const integre = await page.evaluate(async (texte) => {
            const relu = await window.CodexData.chargerDepuisFichier(new File([texte], 'codex-data.json', { type: 'application/json' }));
            return (await window.CodexData.verifierIntegrite(relu)).valide;
        }, json);
        expect(integre).toBe(true);
    });

    test('annuler après avoir préparé : rien n\'est écrit, ni dans les fiches, ni dans le trimestre, ni le pseudonyme', async ({ page }) => {
        const fenetre = await ouvrirSurDeuxTrimestres(page);
        await fenetre.locator('[data-cloture="confirmer-notes"]').click();
        await fenetre.locator('#cloture-pseudonyme').fill(PSEUDO);
        await fenetre.locator('[data-cloture="preparer"]').click();
        await expect(fenetre.locator('.cloture-bilan')).toBeVisible();
        await fenetre.locator('[data-cloture="annuler"]').click();
        await expect(fenetre).toHaveCount(0);
        const etat = await etatEnBase(page);
        expect(etat.clos).toEqual(fiches(ELEVES_CLOS));
        expect(etat.actif).toEqual(fiches(ELEVES_ACTIFS));
        expect(etat.archive).toBe(false);
        expect(etat.pseudonyme).toBe(null);
    });

    test('« Il n\'y est pas » : le fichier ne compte pas, « Clore » reste éteint ; Échap ferme sans rien écrire', async ({ page }) => {
        const fenetre = await ouvrirSurDeuxTrimestres(page);
        await fenetre.locator('[data-cloture="confirmer-notes"]').click();
        await fenetre.locator('#cloture-pseudonyme').fill(PSEUDO);
        await fenetre.locator('[data-cloture="preparer"]').click();
        await expect(fenetre.locator('.cloture-bilan')).toBeVisible();
        const telechargement = page.waitForEvent('download');
        await fenetre.locator('[data-cloture="enregistrer"]').click();
        await telechargement;
        await page.locator('#overlay-ui-dialogue button', { hasText: 'Il n\'y est pas' }).click();
        await expect(fenetre.locator('.cloture-refus')).toHaveText('Le fichier n\'est pas compté comme enregistré. Tu peux l\'enregistrer de nouveau.');
        await expect(fenetre.locator('[data-cloture="clore"]')).toBeDisabled();
        await page.keyboard.press('Escape');
        await expect(fenetre).toHaveCount(0);
        const etat = await etatEnBase(page);
        expect(etat.clos).toEqual(fiches(ELEVES_CLOS));
        expect(etat.archive).toBe(false);
        expect(etat.pseudonyme).toBe(null);
    });

    test('⭐ refuser le fichier : « Clore » s\'allume, et les fiches gardent les deux renseignements (1.322)', async ({ page }) => {
        const fenetre = await ouvrirSurDeuxTrimestres(page);
        await fenetre.locator('[data-cloture="confirmer-notes"]').click();
        await expect(fenetre.locator('[data-cloture-note="attente-fichier"]')).toHaveText('Décide d\'abord du fichier : prépare-le, ou choisis de ne pas en garder.');
        await expect(fenetre.locator('[data-cloture="clore"]')).toBeDisabled();
        await fenetre.locator('[data-cloture="refuser"]').click();
        await expect(fenetre.locator('.cloture-etat')).toHaveText('Aucun fichier gardé : c\'est ton choix.');
        await expect(fenetre.locator('[data-cloture-note="attente-fichier"]')).toBeHidden();
        await expect(fenetre.locator('[data-cloture-note="sans-fichier"]')).toHaveCount(0);
        await page.screenshot({ path: test.info().outputPath('cloture-sans-fichier.png'), fullPage: false });
        await fenetre.locator('[data-cloture="clore"]').click();
        await expect(fenetre).toHaveCount(0);
        const etat = await etatEnBase(page);
        expect(etat.archive).toBe(true);
        expect(etat.clos, '1.322 : les fiches gardent services adaptés et mesure d\'aide').toEqual(fiches(ELEVES_CLOS));
        expect(etat.actif).toEqual(fiches(ELEVES_ACTIFS));
        // La bibliothèque redessinée range le trimestre parmi les clos.
        await expect(page.locator('#modalBibliothequeTrimestres')).toContainText('Clos');
    });
});
