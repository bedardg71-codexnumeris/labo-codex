import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';
import { attendreApplication } from './harness/attendre-application.js';

// 1er janv. 2027 — Labo › Bilan › « Comparer les appréciations » : deux à quatre groupes, lecture seule. Données fictives.
// CE QUE CE BANC NE COUVRE PAS : Safari, l'iPad réel.
const indexHtml = 'file://' + path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'index.html');
const CAPTURES = process.env.CAPTURES || '';

async function ouvrir(page, { largeur = 820, nb = 5, clos = false } = {}) {
    await page.setViewportSize({ width: largeur, height: 1180 });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(({ nb, clos }) => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        const echelle = [['4', 'Tout à fait d’accord', 'accord'], ['3', 'Plutôt d’accord', 'accord'], ['2', 'Plutôt en désaccord', 'desaccord'], ['1', 'Pas du tout d’accord', 'desaccord']].map(([valeur, libelle, sens]) => ({ valeur, libelle, sens }));
        const q = (numero, texte, c) => ({ numero, texte, comptes: { 4: c[0], 3: c[1], 2: c[2], 1: c[3] }, nbSansReponse: 0 });
        const T = [['a2029', 'Automne 2029', 2029, 'A'], ['h2030', 'Hiver 2030', 2030, 'H'], ['a2030', 'Automne 2030', 2030, 'A']];
        const G = [['a2029', '1'], ['h2030', '1'], ['a2030', '1'], ['a2030', '2'], ['a2030', '3']].slice(0, nb);
        const R = [[[3, 8, 8, 3], [6, 9, 5, 2], [4, 9, 7, 2]], [[4, 7, 5, 2], [6, 8, 3, 1], [3, 8, 5, 2]], [[5, 9, 5, 1], [9, 9, 2, 0], [3, 9, 6, 2]], [[6, 8, 3, 0], [8, 7, 2, 0], [5, 8, 3, 1]], [[9, 8, 0, 0], [8, 7, 2, 0], [5, 8, 3, 1]]];
        window.db.setSync('trimestres', T.map(([id, nom, annee, session]) => ({ id, nom, annee, session, actif: id === 'a2030', archive: clos && id === 'a2030' })));
        window.db.setSync('cours', [{ id: 'C1', codeCours: 'FIC-101', nomCours: 'Cours fictif' }]);
        T.forEach(([id]) => window.db.setSync(id + '_groupesCours', G.filter((g) => g[0] === id).map(([t, n]) => ({ id: 'GC' + n, trimestreId: t, coursId: 'C1', groupeNum: '0000' + n, actif: true }))));
        G.forEach(([t, n], i) => window.db.setSync(`${t}_appreciationEnseignement_gc_GC${n}`, { version: 1, groupeCoursId: 'GC' + n, dateImport: '2030-12-20T12:00:00Z', source: 'fictif.csv', nbBulletins: 22, nbBulletinsSansAvis: 0, echelle,
            sections: [{ id: '1', titre: 'L’élève', questions: [q('1.1', 'Je fais les lectures demandées.', R[i][2])] },
                { id: '2', titre: 'Le cours <b>', questions: [q('2.1', 'Le but de chaque séance est clair.', R[i][1])].concat(i ? [q('2.2', 'Je connais les critères <i>avant</i> de remettre un travail.', R[i][0])] : []) },
                { id: '3', titre: 'L’évaluation', questions: [q('3.1', 'Les consignes des travaux sont claires.', R[i][0])] }],
            commentaires: null, forme: { horsClassement: i === 2 ? ['1'] : [] } }));
        window.trimestreActif = 'a2030';
        window.db.setSync('trimestreActif', 'a2030');
        window.afficherSection('labo');
        window.afficherSousSection('labo-bilan');
    }, { nb, clos });
    await page.locator('.bilan-nav').getByRole('button', { name: 'Comparer les appréciations' }).click();
    return page.locator('#bilan-vue-comparaison');
}
const textes = (zone) => zone.locator('.comparaison-avis-question .appreciation-question-texte').evaluateAll((l) => l.map((x) => x.firstChild.textContent));
const choix = (zone, nom) => zone.getByLabel(nom, { exact: true });

test('les quatre groupes les plus récents, les plus grands écarts d\'abord ; les choix suivent ; rien n\'est écrit', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    const zone = await ouvrir(page);
    const stock = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => /appreciation/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])));
    const avant = await stock();
    await expect(choix(zone, 'Automne 2029, gr. 1')).not.toBeChecked();
    await expect(choix(zone, 'Automne 2029, gr. 1')).toBeDisabled();
    await expect(choix(zone, 'Automne 2030, gr. 3')).toBeChecked();
    // La section exclue du classement dans un des groupes part décochée ; le balisage d'un fichier s'affiche tel quel.
    await expect(choix(zone, '1. L’élève')).not.toBeChecked();
    await expect(choix(zone, '2. Le cours <b>')).toBeChecked();
    expect(await textes(zone)).toEqual(['Je connais les critères <i>avant</i> de remettre un travail.', 'Les consignes des travaux sont claires.', 'Le but de chaque séance est clair.']);
    const premiere = zone.locator('.comparaison-avis-question').first();
    await expect(premiere.locator('.comparaison-avis-groupes > li')).toHaveCount(4);
    await expect(premiere.locator('.comparaison-avis-ecart')).toContainText('Écart de 39 points');
    await expect(zone.locator('.comparaison-avis-question').last().locator('.comparaison-avis-ecart')).toContainText('Peut tenir à une ou deux réponses');

    // Un groupe de moins libère une place ; le plus ancien n'a pas la question 2.2.
    // Au clavier : sous Safari du Mac, un clic ne donne pas le focus à une case, et c'est au clavier que le focus compte.
    await choix(zone, 'Automne 2030, gr. 3').focus();
    await page.keyboard.press('Space');
    await expect(choix(zone, 'Automne 2030, gr. 3')).not.toBeChecked();
    await expect(choix(zone, 'Automne 2030, gr. 3')).toBeFocused();
    await choix(zone, 'Automne 2029, gr. 1').check();
    await expect(zone).toContainText('Question absente de ce questionnaire');
    await choix(zone, 'Ordre du questionnaire').check();
    await choix(zone, '1. L’élève').check();
    expect((await textes(zone))[0]).toBe('Je fais les lectures demandées.');

    for (const g of ['Hiver 2030, gr. 1', 'Automne 2030, gr. 1', 'Automne 2030, gr. 2']) await choix(zone, g).uncheck();
    await expect(zone).toContainText('Choisis au moins deux groupes.');
    expect(await stock()).toBe(avant);
    expect(erreurs).toEqual([]);
});

test('un seul groupe : l\'écran dit quoi faire ; dans un trimestre clos, les choix restent possibles', async ({ page }) => {
    await expect(await ouvrir(page, { nb: 1 })).toContainText('Une seule est importée.');
    const zone = await ouvrir(page, { clos: true });
    await choix(zone, 'Ordre du questionnaire').check();
    await expect(zone.locator('.appreciation-sous-titre').first()).toHaveText('2. Le cours <b>');
});

for (const [largeur, theme] of [[820, 'clair'], [390, 'sombre'], [1180, 'sombre']]) {
    test(`${largeur} px, ${theme} : rien ne déborde, les cibles font 44 px`, async ({ page }) => {
        const zone = await ouvrir(page, { largeur });
        if (theme === 'sombre') await page.evaluate(() => { document.getElementById('btn-toggle-theme-nav').click(); });
        const m = await zone.evaluate((z) => ({
            deborde: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),   // la gouttière de défilement donne moins de zéro
            dehors: Array.from(z.querySelectorAll('*')).filter((e) => e.getBoundingClientRect().right > window.innerWidth + 0.5).length,
            petites: Array.from(z.querySelectorAll('label')).filter((l) => l.getBoundingClientRect().height < 43.5).length
        }));
        expect(m).toEqual({ deborde: 0, dehors: 0, petites: 0 });
        if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, `comparaison-${largeur}-${theme}.png`), fullPage: true });
    });
}
