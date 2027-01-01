import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { texteDuFichier, enWindows1252 } from '../fixtures/appreciation-fictive.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// PORTRAIT DE FIN DE TRIMESTRE, LOT 1 (24 déc. 2026) — l'import de l'appréciation de l'enseignement, PAR L'ÉCRAN :
// Labo › Bilan › « Importer les résultats ». Le fichier est FICTIF (tests/fixtures/appreciation-fictive.js) :
// Windows-1252, point-virgule, deux colonnes par question, une question ouverte. Écrit et éprouvé sous Chromium
// (session cloud) ; le verdict WebKit se prend sur le Mac.
//
// Captures (facultatives) : CAPTURES=/un/dossier [LARGEUR=820] npx playwright test -c playwright.chromium.config.js <ce fichier>

// `net::ERR_FAILED` : le masque CSS d'une icône (styles.css), que Chromium refuse sous file:// ; WebKit ne le dit pas.
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i, /net::ERR_FAILED/i,
    // WebKit sous file:// le dit pour la même ressource que Chromium refuse en silence (vu le 24 déc. 2026, WebKit de Linux).
    /Access-Control-Allow-Origin/i];
const T = 'h2031';
const CAPTURES = process.env.CAPTURES || '';

async function capturer(page, nom) {
    if (CAPTURES) await page.locator('#appreciation-zone').screenshot({ path: path.join(CAPTURES, nom + '.png') });
}

async function ouvrir(page, { clos = false } = {}) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    page.on('dialog', (d) => { erreurs.push(`dialogue: ${d.message()}`); d.dismiss().catch(() => {}); });
    await page.setViewportSize({ width: Number(process.env.LARGEUR) || 1180, height: 820 });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(({ T, clos }) => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre fictif', annee: 2031, session: 'H', actif: true, archive: clos }]);
        window.db.setSync('cours', [{ id: 'cours-appr', codeCours: 'FIC-101', titre: 'Cours fictif' }]);
        window.db.setSync(T + '_groupesCours', [
            { id: 'GC_A', trimestreId: T, coursId: 'cours-appr', groupeNum: '01', actif: true },
            { id: 'GC_B', trimestreId: T, coursId: 'cours-appr', groupeNum: '02', actif: true }]);
        window.trimestreActif = T;
        window.db.setSync('trimestreActif', T);
        window.db.setSync('groupeCoursActif', { id: 'GC_A', trimestreId: T });
        window.afficherSection('labo');
        window.afficherSousSection('labo-bilan');
        window.BilanReflexif.afficherVue('import');
    }, { T, clos });
    await page.locator('#appreciation-zone .appreciation').waitFor();
    return erreurs;
}

async function deposer(page) {
    await page.locator('#appreciation-fichier').setInputFiles({
        name: 'appreciation-fictive.csv', mimeType: 'text/csv', buffer: Buffer.from(enWindows1252(texteDuFichier()))
    });
    await expect(page.locator('#appreciation-titre')).toHaveText('Ce que Luciole a compris du fichier');
}

const lue = (page, gc) => page.evaluate((c) => window.db.getSync(c, null), `${T}_appreciationEnseignement_gc_${gc}`);

test('le fichier est lu, confirmé, relu, puis rangé dans son groupe-cours', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const zone = page.locator('#appreciation-zone');
    await expect(zone.locator('.appreciation-groupe')).toHaveCount(2);
    await expect(zone).toContainText('Aucune appréciation importée');
    await capturer(page, '1-accueil');

    await deposer(page);
    // Ce que Luciole a compris : 6 bulletins, 4 questions, 2 commentaires (les deux réponses de ponctuation n'en sont pas).
    await expect(zone.locator('.appreciation-intro')).toContainText('6\u00a0bulletins, 4\u00a0questions, 2\u00a0commentaires');
    await expect(zone.locator('#appreciation-groupe')).toHaveValue('GC_A');
    await expect(zone.locator('#appreciation-colonne')).toHaveValue('Valeur');
    await expect(zone).toContainText('2\u00a0réponses faites seulement de ponctuation ne sont pas comptées comme commentaire.');
    await expect(zone.locator('.appreciation-alerte')).toContainText('1\u00a0bulletin ne porte aucune réponse d\u2019accord ou de désaccord.');
    // Les accents du fichier Windows-1252 sont là.
    await expect(zone.locator('textarea.appreciation-texte').first()).toHaveValue('J\u2019ai assisté aux séances du cours');
    await capturer(page, '2-confirmation');

    // Corriger un texte, nommer une section, masquer un nom, écarter un commentaire.
    await zone.locator('textarea.appreciation-texte').nth(1).fill('J\u2019ai remis mes travaux à la date prévue');
    await zone.locator('textarea.appreciation-texte').nth(1).dispatchEvent('change');
    await zone.locator('#appreciation-section-2').fill('Le cours');
    await zone.locator('#appreciation-section-2').dispatchEvent('change');
    const premier = zone.locator('#appreciation-commentaire-0');
    await premier.getByRole('button', { name: 'Mme', exact: true }).click();
    // Au CLAVIER : le focus gardé après le redessin sert à qui navigue ainsi. Sous Safari du Mac, un clic de souris ne donne
    // pas le focus à un bouton : il n'y a alors rien à garder (même mesure que `439-guides-manquants`, 26 déc. 2026).
    await premier.getByRole('button', { name: 'Tremblay-Fictive', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(premier.getByRole('button', { name: 'Tremblay-Fictive', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(premier.getByRole('button', { name: 'Tremblay-Fictive', exact: true })).toBeFocused();
    await zone.locator('#appreciation-commentaire-1').getByRole('button', { name: 'Écarter ce commentaire' }).focus();
    await page.keyboard.press('Enter');
    await expect(zone.locator('#appreciation-commentaire-1').getByRole('button', { name: 'Garder ce commentaire' })).toBeFocused();
    await capturer(page, '3-relecture');

    // Rien n'est écrit avant la confirmation.
    expect(await lue(page, 'GC_A')).toBeNull();
    await zone.locator('.appreciation-gestes').getByRole('button', { name: 'Enregistrer l\u2019appréciation' }).click();
    await expect(zone.locator('.appreciation-message')).toHaveText('Appréciation enregistrée\u00a0: 6\u00a0bulletins.');

    const enr = await lue(page, 'GC_A');
    expect(enr.nbBulletins).toBe(6);
    expect(enr.nbBulletinsSansAvis).toBe(1);
    expect(enr.sections.map((s) => [s.id, s.titre, s.questions.length])).toEqual([['1', '', 2], ['2', 'Le cours', 2]]);
    expect(enr.sections[0].questions[1].texte).toBe('J\u2019ai remis mes travaux à la date prévue');
    expect(enr.commentaires).toMatchObject({ textes: ['Le cours de [\u2026] était bien structuré.'], nbRecus: 2, nbEcartes: 1 });
    expect(JSON.stringify(enr)).not.toContain('Tremblay');
    expect(JSON.stringify(enr)).not.toContain('1001');

    // Les résultats du groupe : le « % en accord » de 2.2 (quatre réponses exprimées, toutes en accord, deux « ne s'applique pas »).
    const rangee = zone.locator('.appreciation-questions li', { hasText: 'Les rétroactions' });
    await expect(rangee.locator('.appreciation-pourcent')).toHaveText('100\u00a0% en accord');
    await expect(rangee.locator('small')).toHaveText('2.2 \u00b7 2. Le cours');
    await rangee.locator('summary').click();
    await expect(rangee.locator('.appreciation-note')).toBeVisible();
    await expect(rangee.locator('.appreciation-note')).toContainText('Ne s\u2019applique pas\u00a0: 2');
    await expect(zone.locator('.appreciation-commentaires-lus li')).toHaveText(['Le cours de [\u2026] était bien structuré.']);
    await capturer(page, '4-resultats');
    expect(erreurs).toEqual([]);
});

test('un second groupe-cours ne remplace pas le premier, et les choix du premier import sont repris', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const zone = page.locator('#appreciation-zone');
    await deposer(page);
    await zone.locator('#appreciation-section-2').fill('Le cours');
    await zone.locator('#appreciation-section-2').dispatchEvent('change');
    await zone.locator('.appreciation-gestes').getByRole('button', { name: 'Enregistrer l\u2019appréciation' }).click();
    await expect(zone.locator('.appreciation-message')).toContainText('Appréciation enregistrée');

    await deposer(page);
    await expect(zone).toContainText('Tes choix du dernier import sont repris');
    await expect(zone.locator('#appreciation-section-2')).toHaveValue('Le cours');
    await zone.locator('#appreciation-groupe').focus();
    await zone.locator('#appreciation-groupe').selectOption('GC_B');
    // L'écran se redessine (l'avis de remplacement) : le champ garde le focus.
    await expect(zone.locator('#appreciation-groupe')).toBeFocused();
    await zone.locator('.appreciation-gestes').getByRole('button', { name: 'Enregistrer l\u2019appréciation' }).click();
    await expect(zone.locator('.appreciation-message')).toContainText('Appréciation enregistrée');
    expect((await lue(page, 'GC_A')).nbBulletins).toBe(6);
    expect((await lue(page, 'GC_B')).nbBulletins).toBe(6);
    // Les réponses au questionnaire maison (resultatsBilan) ne sont pas touchées.
    expect(await page.evaluate((c) => window.db.getSync(c, null), `${T}_resultatsBilan`)).toBeNull();
    expect(erreurs).toEqual([]);
});

test('sans groupe-cours choisi, rien n\'est enregistré ; un fichier qui n\'est pas un tableau est refusé', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const zone = page.locator('#appreciation-zone');
    await deposer(page);
    await zone.locator('#appreciation-groupe').selectOption('');
    await zone.locator('.appreciation-gestes').getByRole('button', { name: 'Enregistrer l\u2019appréciation' }).click();
    await expect(zone.locator('.appreciation-message')).toHaveText('Choisis le groupe-cours de ce fichier.');
    expect(await lue(page, 'GC_A')).toBeNull();
    await zone.getByRole('button', { name: 'Annuler' }).click();

    await page.locator('#appreciation-fichier').setInputFiles({ name: 'image.csv', mimeType: 'text/csv', buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 1]) });
    await expect(zone.locator('.appreciation-message')).toContainText('Ce fichier n\u2019est pas un tableau de réponses');
    expect(erreurs).toEqual([]);
});

// Lot 3 du portrait (24 déc. 2026, décision 5 du cadrage) : l'appréciation arrive souvent APRÈS la clôture. Le lot 1
// refusait l'import dans un trimestre clos ; il s'offre maintenant, et le fichier s'y lit et s'y range. Le reste du
// trimestre clos est jugé par tests/integration/portrait-trimestres-clos-2026-12-24.spec.js.
test('un trimestre clos offre encore l\'import, et le fichier s\'y range', async ({ page }) => {
    const erreurs = await ouvrir(page, { clos: true });
    const zone = page.locator('#appreciation-zone');
    expect(await page.evaluate(() => window.estTrimestreArchive())).toBe(true);
    await expect(zone).not.toContainText('Ce trimestre est clos');
    await expect(zone.getByRole('button', { name: 'Importer un fichier d\u2019appréciation' })).toBeVisible();
    await deposer(page);
    await zone.locator('.appreciation-gestes').getByRole('button', { name: 'Enregistrer l\u2019appréciation' }).click();
    await expect(zone.locator('.appreciation-message')).toHaveText('Appréciation enregistrée\u00a0: 6\u00a0bulletins.');
    expect((await lue(page, 'GC_A')).nbBulletins).toBe(6);
    expect(erreurs).toEqual([]);
});

// 1er janv. 2027 (Grégoire) : le bouton du bas est à une trentaine de questions, et l'import passait pour fini. L'encadré du
// haut dit que rien n'est encore enregistré, et porte le même bouton.
test('l\'encadré du haut dit que rien n\'est encore enregistré, et son bouton enregistre', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const zone = page.locator('#appreciation-zone');
    await deposer(page);
    const encadre = zone.locator('.appreciation-a-enregistrer');
    await expect(encadre.locator('p')).toHaveText('Ton fichier est lu, mais pas encore enregistré. Vérifie ce que Luciole a compris, relis les commentaires plus bas, puis enregistre.');
    const bouton = encadre.getByRole('button', { name: 'Enregistrer l\u2019appréciation' });
    // Visible sans défiler, au moment où l'écran s'ouvre.
    await expect(bouton).toBeInViewport({ ratio: 1 });
    await capturer(page, '5-encadre');
    expect(await lue(page, 'GC_A')).toBeNull();
    await bouton.click();
    await expect(zone.locator('.appreciation-message')).toHaveText('Appréciation enregistrée\u00a0: 6\u00a0bulletins.');
    await expect(encadre).toHaveCount(0);
    expect((await lue(page, 'GC_A')).nbBulletins).toBe(6);

    // Un fichier sans commentaire : l'encadré n'invite pas à en relire.
    await page.locator('#appreciation-fichier').setInputFiles({
        name: 'sans-commentaire.csv', mimeType: 'text/csv',
        buffer: Buffer.from('Bulletin;Question 1.1- Valeur: Le cours est clair.\n1;4\n2;3\n')
    });
    await expect(encadre.locator('p')).toHaveText('Ton fichier est lu, mais pas encore enregistré. Vérifie ce que Luciole a compris, puis enregistre.');
    expect(erreurs).toEqual([]);
});

// 1er janv. 2027 (Grégoire) : les questions se classent selon les réponses, et une section peut rester hors du classement.
test('les questions se classent selon les réponses, et une section exclue le reste au prochain import', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const zone = page.locator('#appreciation-zone');
    const enregistrer = () => zone.locator('.appreciation-a-enregistrer').getByRole('button').click();
    const numeros = (n) => zone.locator('.appreciation-questions').nth(n).locator('small').allTextContents().then((l) => l.map((t) => t.slice(0, 3)));
    await deposer(page);
    await enregistrer();

    // 2.1 : 60 % ; les trois autres : 100 %, départagées par la part de « Tout à fait d'accord » (1/4, 3/5, 3/5).
    await expect(zone.getByRole('radio', { name: 'Moins appréciées d\u2019abord' })).toBeChecked();
    expect(await numeros(0)).toEqual(['2.1', '2.2', '1.1', '1.2']);
    await capturer(page, '6-moins');
    await zone.getByRole('radio', { name: 'Mieux appréciées d\u2019abord' }).focus();
    await page.keyboard.press('Space');
    await expect(zone.getByRole('radio', { name: 'Mieux appréciées d\u2019abord' })).toBeChecked();
    await expect(zone.getByRole('radio', { name: 'Mieux appréciées d\u2019abord' })).toBeFocused();
    expect(await numeros(0)).toEqual(['1.1', '1.2', '2.2', '2.1']);

    await zone.getByRole('checkbox', { name: 'Section\u00a01' }).uncheck();
    expect(await numeros(0)).toEqual(['2.2', '2.1']);
    await expect(zone).toContainText('Hors du classement');
    expect(await numeros(1)).toEqual(['1.1', '1.2']);
    expect((await lue(page, 'GC_A')).forme.horsClassement).toEqual(['1']);
    await capturer(page, '7-section-exclue');
    await page.evaluate(() => document.body.classList.toggle('mode-clair'));
    await capturer(page, '8-autre-theme');
    await page.evaluate(() => document.body.classList.toggle('mode-clair'));

    await zone.getByRole('checkbox', { name: 'Section\u00a02' }).uncheck();
    await expect(zone).toContainText('Aucune section à classer.');
    await zone.getByRole('checkbox', { name: 'Section\u00a02' }).check();

    await zone.getByRole('radio', { name: 'Ordre du questionnaire' }).check();
    await expect(zone.getByText('Sections à classer')).toHaveCount(0);
    expect(await numeros(0)).toEqual(['1.1', '1.2']);

    // Le même questionnaire pour l'autre groupe : la section 1 y est déjà hors du classement.
    await deposer(page);
    await zone.locator('#appreciation-groupe').selectOption('GC_B');
    await enregistrer();
    expect((await lue(page, 'GC_B')).forme.horsClassement).toEqual(['1']);
    expect(erreurs).toEqual([]);
});
