import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// RÉUNIR DEUX CODEX CONFIGURÉS SÉPARÉMENT POUR LE MÊME COURS — 31 DÉCEMBRE 2026 (1.318.1, C3)
// =======================================================================
// La même classe est créée par l'écran « Ta classe » sur deux appareils (deux contextes), chacun avec son horloge, sa
// production et ses évaluations. « Relier » : un cours, un groupe, une production, chaque note chez le bon élève.
// Noms fictifs. Ne juge pas : les fichiers des productions (codex-1182), le vrai corpus.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TROIS = '9990001, Albatros, Ada\n9990002, Baobab, Boréal\n9990003, Cèdre, Cléo';

/** Un appareil configuré de zéro : la classe par l'écran, une production et ses évaluations. */
async function appareil(page, { jour, cours, liste, production, notes }) {
    page.setDefaultTimeout(15000);
    await page.clock.setFixedTime(new Date(jour));
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    await page.evaluate(() => { window.backupReminder.reporterApresMiseAJourDuCodex(); window.VueSimple.aller('classe'); });
    await page.locator('#vs-nom-cours').fill(cours);
    for (const [c, d] of [['dateDebut', '2027-01-20'], ['finCours', '2027-05-14'], ['finTrimestre', '2027-05-28']]) await page.locator('#vs-date-' + c).fill(d);
    await page.locator('#vs-liste').fill(liste);
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    await page.evaluate(async ({ production, notes }) => {
        const g = db.getSync(cle('groupesCours'), [])[0];
        await modifierEtAnnoncer(cle('productions'), (l) => (l || []).concat([{ id: production, titre: 'Dissertation 1', type: 'travail', ponderation: 30, coursId: g.coursId, dansBibliotheque: true }]), []);
        await modifierEtAnnoncer(cle('evaluationsSauvegardees'), (l) => (l || []).concat(Object.keys(notes).map((da) => ({
            id: 'EVAL_' + production + da, etudiantDA: da, etudiantNom: da, productionId: production, productionNom: 'Dissertation 1',
            groupeCoursId: g.id, coursId: g.coursId, verrouillee: true, statutRemise: 'remis', noteFinale: notes[da], dateModification: new Date().toISOString() }))), []);
        db.setSync('_codex_etat', { actif: true, nom: 'Codex', derniereSauvegarde: new Date().toISOString(), modificationsDepuis: null, manifeste: null, temoinFiable: true });
        await db.flush();
    }, { production, notes });
}

const lire = (page) => page.evaluate(() => {
    const t = (k) => db.getSync(cle(k), []);
    return {
        cours: db.getSync('cours', []).length, groupes: t('groupesCours').length, trimestres: db.getSync('trimestres', []).length,
        productions: t('productions').map((p) => p.id),
        classe: obtenirEtudiantsCoursActif().map((e) => e.prenom).sort(),
        notes: t('evaluationsSauvegardees').map((e) => [e.etudiantDA, e.noteFinale, e.productionId, e.groupeCoursId === t('groupesCours')[0].id]).sort()
    };
});

/** Les deux appareils, puis « Fusionner avec un codex… » sur le premier. */
async function jusquALaQuestion(page, browser, coursLabas) {
    const contexte = await browser.newContext();
    const autre = await contexte.newPage();
    await appareil(autre, { jour: '2027-01-06T20:30:00', cours: coursLabas, liste: TROIS + '\n9990004, Dahlia, Dan', production: 'PROD_IPAD', notes: { 9990002: 81, 9990003: 86 } });
    const b64 = await autre.evaluate(async () => {
        window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
        const o = new Uint8Array(await (await Codex.generer({ nom: 'Codex de l\'iPad' })).blob.arrayBuffer());
        return btoa(Array.from(o, (x) => String.fromCharCode(x)).join(''));
    });
    await contexte.close();
    const fichier = test.info().outputPath('ipad.zip');
    fs.writeFileSync(fichier, Buffer.from(b64, 'base64'));

    await appareil(page, { jour: '2027-01-05T10:00:00', cours: 'Philosophie', liste: TROIS, production: 'PROD_MAC', notes: { 9990001: 72, 9990003: 77 } });
    await page.reload();
    await attendreApplication(page);
    await page.locator('#btn-codex').click();
    const [choix] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#codex-menu-fusionner').click()]);
    await choix.setFiles(fichier);
    return page.locator('#overlay-ui-dialogue');
}

test('« Relier » : un cours, un groupe, une production, chaque note chez son élève', async ({ page, browser }) => {
    test.setTimeout(90000);
    const question = await jusquALaQuestion(page, browser, ' philosophie');
    await expect(question).toContainText('Le même cours, créé sur deux appareils ?');
    await expect(question).toContainText(/Pour Hiver 2027, ce fichier et ton espace ont chacun «\sPhilosophie\s», créé séparément\./);
    await question.getByRole('button', { name: 'Relier', exact: true }).click();

    const fenetre = page.locator('#fusion-codex-fenetre');
    await expect(fenetre).toContainText('1 évaluation et 1 élève');
    const cleo = fenetre.locator('.fusion2-rangee', { hasText: '9990003' });
    await expect(cleo, 'la note de Cléo, donnée des deux côtés, est montrée').toContainText('77');
    await expect(cleo).toContainText('86');
    await fenetre.getByRole('button', { name: 'Tout garder d\'ici' }).click();
    await fenetre.locator('[data-fusion="fusionner"]').click();
    await expect(page.getByText('Fusion terminée.', { exact: false })).toBeVisible({ timeout: 30000 });
    await page.locator('#overlay-ui-dialogue').getByRole('button', { name: 'Fermer', exact: true }).click();
    const attendu = {
        cours: 1, groupes: 1, trimestres: 1, productions: ['PROD_MAC'], classe: ['Ada', 'Boréal', 'Cléo', 'Dan'],
        notes: [['9990001', 72, 'PROD_MAC', true], ['9990002', 81, 'PROD_MAC', true], ['9990003', 77, 'PROD_MAC', true]]
    };
    expect(await lire(page)).toEqual(attendu);
    await page.evaluate(() => db.flush());
    page.once('dialog', (d) => d.accept());
    await page.reload();
    await attendreApplication(page);
    expect(await lire(page), 'la même chose après un rechargement').toEqual(attendu);
});

test('un cours d’un autre nom garde l’ancienne mise en garde, et « Annuler » n’écrit rien', async ({ page, browser }) => {
    test.setTimeout(90000);
    const question = await jusquALaQuestion(page, browser, 'Littérature');
    await expect(question).toContainText('Ce fichier ne parle pas des mêmes cours');
    await question.getByRole('button', { name: 'Annuler', exact: true }).click();
    expect(await lire(page)).toMatchObject({ cours: 1, groupes: 1, productions: ['PROD_MAC'], classe: ['Ada', 'Boréal', 'Cléo'] });
});
