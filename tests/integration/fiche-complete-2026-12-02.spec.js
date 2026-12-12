import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// LA FICHE D'UNE PRATIQUE OFFRE CE QUE L'ÉCRAN « TA PRATIQUE DE NOTATION » SAIT RÉGLER (2 déc. 2026).
// Rapport : plans de travail/RAPPORT-2026-12-02-fiche-complete.md ; banc unitaire : tests/unit/fiche-complete-2026-12-02.test.js.
//   A  le chemin vécu par un testeur : « + Nouvelle pratique » › « Partir d'un modèle » › « Modèle cumulatif » › « Appliquer
//      au cours actif », puis Évaluation › Tableau de notation. Le tableau nomme la condition et le geste ; « En points »
//      dans la fiche l'ouvre ; un résultat inscrit en points est « Évalué » dans la Liste (le « Non reçu » du 2 déc.) ;
//      l'inscription est ensuite figée, et le message ne dit plus le geste.
//   B  « Quel résultat compte après une reprise ? » dans la fiche : paraît avec les jetons, écrit le champ de l'écran
//      simple, et les cases à deux résultats du tableau suivent.
//   C  la carte se compose selon le type ; elle ne paraît pas pour une pratique par spécifications.
// Un espace neuf, né en vue simple (deux étudiant·es fictif·ves), jamais la démo : ses pratiques sont en lecture seule.

// `net::ERR_FAILED` : le masque CSS d'une icône de l'assistant (`icons/luciole/pratique.svg`, styles.css), que Chromium
// refuse de charger depuis `file://`. Mesuré le 2 déc. 2026 : c'est la seule ressource en cause, et elle existe.
// ↻ 2 déc. 2026 (assemblage 1.263.0), sous WebKit : la MÊME ressource, dite autrement. Sondé (requestfailed) : une seule
// requête échoue sur tout le chemin, `icons/luciole/pratique.svg` (type image), à l'ouverture de l'assistant, lancée par le
// masque de `.icone-inline--guide` (styles.css) ; WebKit la refuse depuis `file://` et écrit deux lignes en console,
// « Origin null is not allowed by Access-Control-Allow-Origin » puis « Failed to load resource: Origin null… ». C'est le
// banc (pas d'origine sous `file://`), pas le code du lot : en ligne, la page et l'icône ont la même origine. Le même
// motif que reserve-reouverture-cartouches-637 et import-cartouche-renommee-654.
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i, /net::ERR_FAILED/i,
    /Origin null is not allowed by Access-Control-Allow-Origin/i];
const LISTE = '9990001, Albatros, Ada\n9990002;Baobab;Boréal';
const GESTE = 'ouvre la fiche de la pratique et choisis « En points » sous « L’inscription des résultats ».';

async function espaceNeuf(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    page.on('dialog', async (d) => { await d.accept(); });
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.locator('#simple-accueil-contenu [data-param="classe"]').click();
    await page.fill('#vs-liste', LISTE);
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    return erreurs;
}

const vue = async (page, laquelle) => {
    await page.evaluate((v) => window.VueSimple.basculer(v), laquelle);
    await page.waitForFunction((v) => window.VueSimple.vueCourante() === v, laquelle);
};
const pratiques = async (page) => {
    await page.locator('button[data-onglet="conception"]').click();
    await page.getByRole('button', { name: 'Pratiques', exact: true }).first().click();
    await expect(page.locator('[data-action="creerNouvellePratique"]')).toBeVisible();
};
const tableau = async (page) => {
    await page.locator('button[data-onglet="evaluations"]').click();
    await page.getByRole('button', { name: 'Tableau de notation', exact: true }).first().click();
    await expect(page.locator('#evaluations-tableau .tn-titre')).toBeVisible();
};

/** Le chemin du testeur : l'assistant, « Partir d'un modèle », « Modèle cumulatif », puis « Appliquer au cours actif ». */
async function modeleCumulatifApplique(page) {
    await vue(page, 'etendue');
    await pratiques(page);
    await page.locator('[data-action="creerNouvellePratique"]').click();
    await page.getByText("Partir d'un modèle", { exact: true }).click();
    await page.getByRole('button', { name: /Suivant/ }).click();
    await page.locator('label', { hasText: 'Modèle cumulatif' }).click();
    await page.getByRole('button', { name: /Suivant/ }).click();
    await page.locator('[data-action="creerPratiqueV2"]').click();
    await expect(page.locator('#menuPratiques option', { hasText: 'Modèle cumulatif' })).toHaveCount(1);
    await page.locator('#menuPratiques').selectOption({ label: 'Modèle cumulatif' });
    await expect(page.locator('#mat-titre-pratique')).toHaveText('Modèle cumulatif');
    await page.locator('[data-action="appliquerPratiqueAuCoursActive"]').click();
    await page.waitForFunction(() => !!(db.getSync(cle('groupesCours'), [])[0] || {}).pratiqueId);
}

const pratique = (page) => page.evaluate(() => {
    const p = db.getSync(cle('pratiquesConfigurables'), [])[0];
    return { type: p.type, inscription: p.configuration.inscription || null, repriseCompte: p.configuration.repriseCompte || null };
});

test('A · le chemin du testeur : le tableau nomme la condition et le geste ; « En points » l\'ouvre ; la Liste dit « Évalué » ; puis le verrou', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = await espaceNeuf(page);
    await modeleCumulatifApplique(page);

    // La fiche : « Type de pratique : Cumulative », et la seule case « En points », décochée.
    await expect(page.locator('#mat-pratique-type')).toHaveValue('sommative');
    await expect(page.locator('#mat-carte-inscription')).toBeVisible();
    await expect(page.locator('#mat-carte-inscription h3')).toHaveText('L’inscription des résultats');
    await expect(page.locator('#mat-inscription-points')).toHaveAttribute('type', 'checkbox');
    await expect(page.locator('#mat-inscription-points')).not.toBeChecked();
    await expect(page.locator('#mat-inscription-niveaux-choix')).toBeHidden();
    await expect(page.locator('#mat-reprise-compte')).toBeHidden();

    // Le tableau refuse, et dit pourquoi et comment en sortir.
    await tableau(page);
    await expect(page.locator('#evaluations-tableau .tn-etat-vide')).toContainText('ils viennent de tes évaluations avec une grille : la Liste reste leur vue.');
    await expect(page.locator('#evaluations-tableau .tn-etat-vide')).toContainText(GESTE);
    // La vue simple, pour la même pratique : la même condition, le même geste.
    await vue(page, 'simple');
    await page.locator('.navigation-vue-simple [data-onglet="simple-pratique"]').click();
    await expect(page.locator('#simple-pratique-contenu .vs-etat')).toHaveText('Dans la pratique de ce groupe, les résultats viennent d’évaluations avec une grille : elle se suit en vue étendue. Pour inscrire tes résultats ici, ouvre sa fiche en vue étendue et choisis « En points » sous « L’inscription des résultats ».');
    await vue(page, 'etendue');

    // Le geste : la porte de la fiche, puis « En points ».
    await tableau(page);
    await page.locator('#evaluations-tableau .tn-etat-geste button').click();
    await expect(page.locator('#mat-titre-pratique')).toHaveText('Modèle cumulatif');
    await page.locator('#mat-inscription-points').check();
    await expect.poll(() => pratique(page)).toEqual({ type: 'sommative', inscription: 'points', repriseCompte: null });

    // Le tableau reçoit le groupe : il attend une production.
    await tableau(page);
    await expect(page.locator('#evaluations-tableau .tn-etat-vide')).toHaveText('Aucune production n’entre dans la note de ta pratique. Crée tes productions dans Conception › Productions. Une production entre au tableau quand la case « Consignes transmises » de cette production est cochée pour ce groupe-cours.');   // ↻ 4 déc. 2026 (fermer la notation) : troisième phrase, mot proposé
    await page.locator('button[data-onglet="conception"]').click();
    await page.getByRole('button', { name: 'Productions', exact: true }).first().click();
    await page.locator('[data-action="creerNouvelleProduction"]').click();
    await page.fill('#productionTitre', 'Travail 1');
    await page.selectOption('#productionType', 'travail');
    await page.fill('#productionPonderation', '20');
    await page.locator('#productionEcheanceAssignee').check();
    await page.locator('#btnCreerProduction').click();
    await page.waitForFunction(() => (db.getSync(cle('productions'), []) || []).length === 1);

    // Un résultat en points : 15 sur 20.
    await tableau(page);
    await page.locator('#evaluations-tableau tbody tr:nth-child(1) td.tn-cellule .tn-case').first().click();
    await page.locator('.tn-saisie').fill('15');
    await page.keyboard.press('Enter');
    await expect(page.locator('#evaluations-tableau tbody tr:nth-child(1) .tn-note-valeur')).toHaveText('75');

    // La Liste : « Évalué » à côté de la note, et le compteur le compte (c'était « Non reçu »).
    await page.getByRole('button', { name: 'Liste', exact: true }).first().click();
    const rangee = page.locator('#evaluations-liste table tbody tr', { hasText: 'Albatros' });
    await expect(rangee).toContainText('Évalué');
    await expect(rangee).not.toContainText('Non reçu');
    await expect(page.locator('#evaluations-liste')).toContainText('(1 évalué(s))');

    // Le verrou de l'écran simple : un résultat existe, l'inscription ne change plus, et la fiche le dit.
    await page.evaluate(() => window.ouvrirReglagesPratique(db.getSync(cle('pratiquesConfigurables'), [])[0].id));
    await expect(page.locator('#mat-inscription-figee')).toBeVisible();
    await expect(page.locator('#mat-inscription-figee')).toHaveText('Ce groupe a déjà des résultats : la façon d’inscrire un résultat ne change plus.');
    await expect(page.locator('#mat-inscription-points')).toBeDisabled();
    await expect(page.locator('#mat-inscription-points')).toBeChecked();
    expect(erreurs).toEqual([]);
});

test('A2 · une cumulative déjà évaluée avec une grille : l\'inscription est figée, et le tableau ne dit pas un geste impossible', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = await espaceNeuf(page);
    await modeleCumulatifApplique(page);
    // Une copie avec grille, posée dans les données du banc (le formulaire d'évaluation n'est pas l'objet de ce banc).
    await page.evaluate(() => {
        const gc = db.getSync(cle('groupesCours'), [])[0];
        db.setSync(cle('evaluationsSauvegardees'), [{ id: 'EV1', etudiantDA: '9990001', productionId: 'P0', groupeCoursId: gc.id, coursId: gc.coursId,
            criteres: [{ critereId: 'c1', niveauSelectionne: 'M' }], noteFinale: 75, niveauFinal: 'M', verrouillee: true, statutRemise: 'evalue' }]);
    });
    await page.locator('#menuPratiques').selectOption({ index: 1 });
    await expect(page.locator('#mat-inscription-figee')).toBeVisible();
    await expect(page.locator('#mat-inscription-points')).toBeDisabled();
    const avant = await page.evaluate(() => JSON.stringify(db.getSync(cle('pratiquesConfigurables'), [])));
    await tableau(page);
    const message = page.locator('#evaluations-tableau .tn-etat-vide');
    await expect(message).toHaveText('Le tableau sert aux pratiques dont les résultats s’inscrivent en points ou en niveaux. Dans la pratique de ce groupe-cours, ils viennent de tes évaluations avec une grille : la Liste reste leur vue.');
    await expect(page.locator('#evaluations-tableau .tn-etat-geste')).toHaveCount(0);
    expect(await page.evaluate(() => JSON.stringify(db.getSync(cle('pratiquesConfigurables'), [])))).toBe(avant);
    expect(erreurs).toEqual([]);
});

test('B · « Quel résultat compte après une reprise ? » dans la fiche : paraît avec les jetons, et les cases à deux résultats suivent', async ({ page }) => {
    test.setTimeout(150000);
    const erreurs = await espaceNeuf(page);
    await modeleCumulatifApplique(page);
    await page.locator('#mat-inscription-points').check();
    await expect.poll(() => pratique(page).then((p) => p.inscription)).toBe('points');
    await expect(page.locator('#mat-reprise-compte')).toBeHidden();

    // Les jetons : la pratique devient hybride par ses reprises, et le réglage paraît, sur « Le meilleur des deux résultats ».
    await page.locator('#mat-accordeon-jetons .accordeon-header').click();
    await page.locator('#mat-jetons-actif').check();
    await expect(page.locator('#mat-reprise-compte')).toBeVisible();
    await expect(page.locator('#mat-reprise-compte legend')).toHaveText('Quel résultat compte après une reprise ?');
    // La portée du réglage (acceptée par Grégoire, 2 déc. 2026, 11 h 20) : sous la question, visible avec elle.
    await expect(page.locator('#mat-reprise-compte legend + p')).toHaveText('Ce réglage vaut pour les reprises inscrites au tableau.');
    await expect(page.locator('#mat-reprise-compte-portee')).toBeVisible();
    await expect(page.locator('input[name="mat-reprise-compte"][value="meilleur"]')).toBeChecked();
    await page.locator('input[name="mat-reprise-compte"][value="reprise"]').check();
    await expect.poll(() => pratique(page).then((p) => p.repriseCompte)).toBe('reprise');

    // En vue simple : l'écran lit le même champ ; une production, un résultat (15 sur 20), sa reprise (10 sur 20).
    await vue(page, 'simple');
    await page.locator('.navigation-vue-simple [data-onglet="simple-pratique"]').click();
    await expect(page.locator('#vs-bloc-reprise')).toContainText('Le résultat de la reprise');
    await expect(page.locator('#simple-pratique-contenu')).not.toContainText('reprises inscrites au tableau');   // la vue simple ne change pas
    await page.locator('.navigation-vue-simple [data-onglet="simple-resultats"]').click();
    await page.locator('#simple-resultats-contenu [data-action="VueSimple.ouvrirProduction"]').first().click();
    await page.fill('#vs-production-nom', 'Travail 1');
    await page.fill('#vs-production-points', '20');
    await page.locator('[data-action="VueSimple.ajouterProduction"]').click();
    const laCase = page.locator('#vs-tableau-hote tbody tr:nth-child(1) td.tn-cellule:nth-of-type(1) .tn-case');
    const note = page.locator('#vs-tableau-hote tbody tr:nth-child(1) .tn-note-valeur');
    await laCase.click();
    await page.locator('.tn-saisie').fill('15');
    await page.keyboard.press('Enter');
    await expect(note).toHaveText('75');
    await laCase.click();
    await page.locator('.tn-panneau [data-tn-geste="reprise"]').click();
    await page.locator('.tn-saisie').fill('10');
    await page.keyboard.press('Enter');
    await expect(note).toHaveText('50');   // le résultat de la reprise compte : 10 sur 20

    // Dans la fiche : « Le meilleur des deux résultats ». La case à deux résultats est marquée de nouveau, sans copie créée ni retirée.
    await vue(page, 'etendue');
    await page.evaluate(() => window.ouvrirReglagesPratique(db.getSync(cle('pratiquesConfigurables'), [])[0].id));
    await expect(page.locator('#mat-reprise-compte')).toBeVisible();
    await expect(page.locator('input[name="mat-reprise-compte"][value="reprise"]')).toBeChecked();
    await page.locator('input[name="mat-reprise-compte"][value="meilleur"]').check();
    await expect.poll(() => pratique(page).then((p) => p.repriseCompte)).toBe(null);
    await expect.poll(() => page.evaluate(() => db.getSync(cle('evaluationsSauvegardees'), []).map((e) => [e.noteFinale, !!e.remplaceeParId]))).toEqual([[75, false], [50, true]]);
    await vue(page, 'simple');
    await page.locator('.navigation-vue-simple [data-onglet="simple-resultats"]').click();
    await expect(note).toHaveText('75');
    expect(erreurs).toEqual([]);
});

test('C · la carte se compose selon le type : deux choix pour « Hybride », rien pour les spécifications ; le champ n\'est pas effacé', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = await espaceNeuf(page);
    await modeleCumulatifApplique(page);
    await page.locator('#mat-inscription-points').check();
    await expect.poll(() => pratique(page).then((p) => p.inscription)).toBe('points');

    await page.locator('#mat-pratique-type').selectOption('standards');
    await expect(page.locator('#mat-inscription-points')).toHaveAttribute('type', 'radio');
    await expect(page.locator('#mat-inscription-niveaux-choix')).toBeVisible();
    await expect(page.locator('#mat-inscription-points')).toBeChecked();
    await page.locator('#mat-inscription-niveaux').check();
    await expect.poll(() => pratique(page)).toEqual({ type: 'standards', inscription: null, repriseCompte: null });
    await page.locator('#mat-inscription-points').check();
    await expect.poll(() => pratique(page)).toEqual({ type: 'standards', inscription: 'points', repriseCompte: null });

    // Par spécifications : la carte ne paraît pas ; le champ reste, et le tableau ne le lit pas (ses cases sont celles des spécifications).
    await page.locator('#mat-pratique-type').selectOption('specifications');
    await expect(page.locator('#mat-carte-inscription')).toBeHidden();
    await expect.poll(() => pratique(page)).toEqual({ type: 'specifications', inscription: 'points', repriseCompte: null });
    // Un type, deux paliers et une production de ce type, posés dans les données du banc : le tableau montre alors ses cases.
    await page.evaluate(() => {
        const l = db.getSync(cle('pratiquesConfigurables'), []);
        l[0].configuration.typesTravaux = [{ id: 't1', nom: 'Atelier' }];
        l[0].configuration.forfaits = [{ lettre: 'Réussi', note: 80, travaux: { t1: 1 } }, { lettre: 'Plancher', note: 50, travaux: {} }];
        db.setSync(cle('pratiquesConfigurables'), l);
        const gc = db.getSync(cle('groupesCours'), [])[0];
        db.setSync(cle('productions'), [{ id: 'P1', titre: 'Atelier 1', type: 't1', coursId: gc.coursId, ponderation: 20, dateEcheance: null }]);
        if (window.invaliderCachePratique) window.invaliderCachePratique();
    });
    await tableau(page);
    await expect(page.locator('#evaluations-tableau .tn-case').first()).toBeVisible();
    await expect(page.locator('#evaluations-tableau .tn-legende-aide')).toContainText('Au clavier : A ou N');   // les cases des spécifications
    await expect(page.locator('#evaluations-tableau .tn-production-points')).toHaveCount(0);                   // pas celles des points
    expect(erreurs).toEqual([]);
});

test('D · une pratique à deux blocs : l\'écran simple n\'offre plus de régler une règle que le calcul ne lit pas (mesure du 1er déc., § 3 I)', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = await espaceNeuf(page);
    // Une pratique hybride née à l'écran simple (« Je retiens les meilleurs résultats », 3) : un bloc, sa règle se règle ici.
    await page.locator('.navigation-vue-simple [data-onglet="simple-pratique"]').click();
    await page.locator('[data-action="VueSimple.choisirFamille"][data-param="hybride"]').click();
    await page.locator('input[name="vs-hybride-selection"][value="meilleurs"]').check();
    await page.fill('#vs-hybride-nombre', '3');
    await page.locator('#vs-hybride-creer').click();
    await expect(page.locator('#vs-bloc-regle [data-action="VueSimple.regler"]')).toBeVisible();
    // La même, sous la forme d'avant le 29 nov. : deux blocs actifs, la méthode du portfolio restée « meilleurs ».
    await page.evaluate(() => {
        const l = db.getSync(cle('pratiquesConfigurables'), []);
        l[0].configuration.categories = { actif: true, selection: { nombreARetenir: 2, ponderation: 65, regle: 'recents' }, obligatoires: { ponderation: 35 } };
        db.setSync(cle('pratiquesConfigurables'), l);
    });
    await page.locator('.navigation-vue-simple [data-onglet="simple-classe"]').click();
    await page.locator('.navigation-vue-simple [data-onglet="simple-pratique"]').click();
    await expect(page.locator('#vs-bloc-regle')).toBeVisible();
    await expect(page.locator('#vs-bloc-regle [data-action="VueSimple.regler"]')).toHaveCount(0);
    await expect(page.locator('#vs-bloc-regle')).toContainText('La règle de cette pratique se change en vue étendue.');   // ↻ 6 déc. 2026 (Grégoire, 3 h 10) : retour à la phrase d'avant le lot
    expect(erreurs).toEqual([]);
});
