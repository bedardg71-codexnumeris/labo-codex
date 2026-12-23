import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { ouvrirEspaceVide, mettreLaClasseEnPlace } from './harness/classe-de-banc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// L'EXPORT ANONYMISÉ POUR LA RECHERCHE, FORMAT 1.4, SUR LA VRAIE PAGE (lot du 6 déc. 2026)
// =======================================================================
//
// Le pack démo (DA et noms manifestement fictifs, « DEMO004 »…), le vrai index.html, le vrai bouton
// « Générer l'export anonymisé » de Réglages › Données, et les deux fichiers réellement téléchargés :
//  · #1061 — les captures hebdomadaires partent (la démo en porte ; avant, la liste sortait vide) ;
//  · #1074 — ni programme, ni services adaptés, ni résultats ultérieurs (la démo donne un programme à chaque élève) ;
//  · #1249 — la copie « plagiat » de la démo part avec son statut, sans niveaux ni note ;
//  · #584  — les deux repères partent avec chaque échelle ;
//  · le fichier anonyme ne porte aucun DA ni nom de la démo.
// Puis, dans un espace vide (classe de banc) : #1073, les colonnes Groupe et Cours du CSV de synthèse.
// La logique fine est tenue par tests/unit/sentinelle-export-recherche-format-1-4.test.js.
// Chromium ici ; le verdict WebKit se prend sur le Mac.

async function lireTelechargement(telechargement) {
    return fs.readFileSync(await telechargement.path(), 'utf8');
}

test('démo — « Générer l\'export anonymisé » : le format 1.4, par le vrai bouton', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(() => activerModeDemo());
    // La démo est en place quand ses élèves et ses captures sont lisibles (une condition, pas un délai).
    await page.waitForFunction(() => (db.getSync(cle('groupeEtudiants'), []) || []).length > 5
        && !!(db.getSync(cle('snapshots') + '_' + obtenirIdContexteActif(), null) || {}).hebdomadaires, null, { timeout: 30000 });
    const eleves = await page.evaluate(() => (db.getSync(cle('groupeEtudiants'), []) || []).map((e) => ({ da: e.da, nom: e.nom, prenom: e.prenom, programme: e.programme })));
    expect(eleves.length).toBeGreaterThan(5);
    expect(eleves.some((e) => e.programme), 'la démo donne un programme à ses élèves').toBe(true);

    await page.evaluate(() => { afficherSection('reglages'); afficherSousSection('reglages-donnees'); });
    const bouton = page.locator('[data-action="exporterFormatRecherche"]');
    // Le bouton vit dans l'accordéon « Captures et recherche », fermé à l'arrivée.
    const accordeon = page.locator('#accordeon-captures-recherche');
    if (await accordeon.evaluate((el) => el.classList.contains('ferme'))) await accordeon.locator('.accordeon-header').click();
    await expect(accordeon).not.toHaveClass(/ferme/);
    await expect(bouton).toBeVisible();

    const telechargements = [];
    page.on('download', (d) => telechargements.push(d));
    // L'horloge de la page est tenue : on la fait avancer (sans pause) au-delà des 500 ms où l'ancien code lançait la table.
    await page.clock.install();
    await bouton.click();
    // Le bouton appelle `exporterFormatRecherche` directement, sans fenêtre de résultat. #1060 (8 déc. 2026) : un seul
    // téléchargement, le fichier anonyme ; la table de correspondance n'est plus téléchargée d'office.
    await expect.poll(() => telechargements.length, { timeout: 20000 }).toBe(1);
    await page.clock.runFor(2000);
    await expect.poll(async () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(true))))).toBe(true);
    expect(telechargements.map((d) => d.suggestedFilename()).join(' ')).not.toMatch(/PRIVE/);

    const anonyme = telechargements.find((d) => /_anonyme_/.test(d.suggestedFilename()));
    const texte = await lireTelechargement(anonyme);
    const fichier = JSON.parse(texte);

    // 14 déc. 2026 (PR 139, lot A « Traces d'apprentissage ») : le format passe à 1.5, `profilsRLO` retiré.
    // ↻ 1.6 = lot B des traces, 1.277 (15 déc. 2026) : `hors_copie[].par_critere`, ajout additif (les sentinelles Vitest le disent déjà).
    expect(fichier.meta.version_format).toBe('1.7');   // ↻ 1.7 = #1074, 1.286 (22 déc. 2026) : evaluations[].diagnostique, ajout additif
    expect(fichier).not.toHaveProperty('profilsRLO');
    // Décision du 8 déc. 2026 (point 3) : le fichier dit de recalculer les captures avant d'exporter (geste 2 du rapport).
    expect(texte).toContain('« Recalculer les captures »');

    // #1061 : des captures, avec des indices.
    const captures = fichier.calculs.snapshots_hebdomadaires;
    expect(captures.length).toBeGreaterThan(0);
    expect(captures.every((c) => c.contexte_capture && c.indices_par_etudiant.length > 0)).toBe(true);

    // #1074 : aucune des trois clés, et aucun programme de la démo dans le texte.
    expect(texte).not.toMatch(/"(programme|services_adaptes|resultats_ulterieurs)"\s*:/);
    for (const e of eleves) if (e.programme) expect(texte, 'programme ' + e.programme).not.toContain(e.programme);
    for (const e of fichier.observations.etudiants) expect(Object.keys(e).sort()).toEqual(['id_anonyme', 'profil', 'statut']);

    // #1249 : la copie non recevable de la démo.
    const nonRecevables = fichier.observations.evaluations.filter((e) => e.non_recevable);
    expect(nonRecevables.length).toBeGreaterThan(0);
    for (const e of nonRecevables) expect(e).toMatchObject({ criteres: {}, note_finale: null, niveau_final: null });
    expect(fichier.observations.evaluations.some((e) => e.non_recevable === null && Object.keys(e.criteres).length > 0)).toBe(true);

    // #584 : les deux repères, sur chaque échelle (posés ou `null`).
    expect(fichier.contexte.echelles.length).toBeGreaterThan(0);
    for (const e of fichier.contexte.echelles) {
        expect(Object.keys(e)).toEqual(expect.arrayContaining(['seuil_minimal_reussite', 'seuil_maitrise']));
    }
    expect(fichier.contexte.echelles.some((e) => e.seuil_minimal_reussite && e.seuil_maitrise)).toBe(true);

    // Rien de nominatif dans le fichier anonyme.
    for (const e of eleves) {
        expect(texte, 'DA ' + e.da).not.toContain(e.da);
        expect(texte, 'nom ' + e.nom).not.toContain(e.nom);
        expect(texte, 'prénom ' + e.prenom).not.toContain(e.prenom);
    }

    // #1060 : « Télécharger la table de correspondance », à part ; la mise en garde d'abord, « Annuler » ne donne rien.
    const boutonTable = page.locator('[data-action="telechargerTableCorrespondance"]');
    await expect(boutonTable).toBeVisible();
    await boutonTable.click();
    const dialogue = page.locator('#overlay-ui-dialogue');
    await expect(dialogue).toContainText('ne l\'envoie jamais avec l\'export');
    await dialogue.getByRole('button', { name: 'Annuler' }).click();
    await expect(dialogue).toHaveCount(0);
    // Bien après les 500 ms où l'ancien code lançait la table : toujours un seul fichier.
    expect(telechargements).toHaveLength(1);
    await boutonTable.click();
    await dialogue.getByRole('button', { name: 'Télécharger' }).click();
    await expect.poll(() => telechargements.length, { timeout: 10000 }).toBe(2);
    const prive = telechargements[1];
    expect(prive.suggestedFilename()).toMatch(/^table_correspondance_.+_PRIVE_.+\.json$/);
    const table = JSON.parse(await lireTelechargement(prive));
    expect(Object.keys(table.correspondances).length).toBeGreaterThan(5);
    expect(erreurs).toEqual([]);
});

test('#1073 — espace vide : le CSV de synthèse porte le groupe et le nom du cours', async ({ page }) => {
    test.setTimeout(180000);
    await ouvrirEspaceVide(page, 1180);
    await mettreLaClasseEnPlace(page);
    const attendu = await page.evaluate(() => ({
        cours: db.getSync('infoCours', {}).nomCours,
        groupes: (db.getSync(cle('groupeEtudiants'), []) || []).map((e) => e.groupe)
    }));
    expect(attendu.cours).toBeTruthy();
    const telechargement = page.waitForEvent('download');
    await page.evaluate(() => exporterSyntheseResultatsCSV());
    const lignes = (await lireTelechargement(await telechargement)).split('\r\n').filter(Boolean);
    expect(lignes[0]).toContain('DA,Nom,Prénom,Groupe,Cours');
    const cellules = lignes.slice(1).map((l) => l.split(','));
    expect(cellules.length).toBe(attendu.groupes.length);
    cellules.forEach((c, i) => {
        expect(c[3], 'Groupe').toBe(attendu.groupes[i]);
        expect(c[3]).not.toBe('');
        expect(c[4], 'Cours').toBe(attendu.cours);
    });
});
