import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { repondreAuxQuestions, repondreEtCreer } from './harness/questions-de-la-pratique.js';

// =======================================================================
// LES QUESTIONS D'UNE PRATIQUE, LES MÊMES PARTOUT (31 déc. 2026, js/questions-pratique.js, js/questions-pratique-ecran.js)
// =======================================================================
// Une nouvelle pratique n'a aucune réponse d'avance ; l'écran dit ce qui manque ; chaque réponse change la note comme elle
// le dit. Une pratique existante garde ses réglages et rien ne s'écrit sans un geste. Noms fictifs. CAPTURES_DEMARCHES=<dossier>.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = process.env.CAPTURES_DEMARCHES || '';
const capture = async (page, nom) => { if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, nom + '.png'), fullPage: true }); };

async function ouvrir(page, largeur = 1180) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    await page.evaluate(() => { window.VuesEcrans.choisir('evaluation-pratiques', 'concise'); window.VueSimple.aller('classe'); });
    await page.locator('#vs-liste').fill('9990001, Albatros, Ada\n9990002, Baobab, Boréal');
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    await page.evaluate(() => window.VueSimple.aller('pratique'));
    return erreurs;
}
const ecran = (page) => page.locator('#simple-pratique-contenu');
const manque = (page) => page.locator('#vs-q-manque');
const choisir = (page, cle) => page.locator(`[data-action="VueSimple.choisirFamille"][data-param="${cle}"]`).click();
const modele = (page, m) => page.locator(`[data-action="VueSimple.choisirModele"][data-param="${m}"]`).click();
const repondre = (page, cle, v) => page.locator(`input[name="vs-q-${cle}"][value="${v}"]`).check();
const donnees = (page, k) => page.evaluate((n) => db.getSync(cle(n), null), k);
const pratique = async (page) => ((await donnees(page, 'pratiquesConfigurables')) || []).at(-1);
const reglage = async (page, bloc, pose) => {
    await page.locator(`#vs-bloc-${bloc} [data-action="VueSimple.regler"]`).click();
    await pose();
    await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
};
const debordement = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
async function production(page, nom, points) {
    await page.evaluate(() => window.VueSimple.aller('resultats'));
    await page.locator('#simple-resultats-contenu [data-action="VueSimple.ouvrirProduction"]').first().click();
    await page.fill('#vs-production-nom', nom);
    await page.fill('#vs-production-points', String(points));
    await page.locator('[data-action="VueSimple.ajouterProduction"]').click();
    await expect(page.locator('#vs-tableau-hote .tn-production-titre', { hasText: nom })).toBeVisible();
}
async function ecrire(page, colonne, valeur) {
    await page.locator('#vs-tableau-hote tbody tr').first().locator('.tn-case').nth(colonne).focus();
    await page.keyboard.type(valeur);
    await page.keyboard.press('Enter');
}
const laNote = (page) => page.locator('#vs-tableau-hote .tn-note').first();

test('cumulative : rien n\'est coché, l\'écran nomme ce qui manque ; l\'évaluation à réussir plafonne la note ; la règle se change ensuite', async ({ page }) => {
    test.setTimeout(60000);
    const erreurs = await ouvrir(page);
    await choisir(page, 'cumulative');
    await expect(ecran(page).locator('input:checked')).toHaveCount(0);
    await expect(page.locator('#vs-reglages-creer')).toBeDisabled();
    expect(await donnees(page, 'pratiquesConfigurables')).toEqual(null);
    await capture(page, 'q-cumulative-vide');
    await repondre(page, 'inscription', 'points');
    await repondre(page, 'sortCopieNonRecevable', 'zero');
    await repondre(page, 'sortNonRemis', 'zero');
    await repondre(page, 'evaluationAReussir', 'oui');
    await expect(manque(page)).toContainText('le nom de l\'évaluation à réussir');
    await page.locator('#vs-q-nomEvalVerrouillee').fill('Examen');
    await page.locator('#vs-q-seuilVerrou').fill('60');
    await expect(page.locator('#vs-reglages-creer')).toBeDisabled();
    await expect(manque(page)).toHaveText(/la note maximale sous ce seuil/);
    await page.locator('#vs-q-plafondVerrou').fill('55');
    await expect(manque(page)).toHaveText('');
    await capture(page, 'q-cumulative-remplie');
    await page.locator('#vs-reglages-creer').click();
    await expect(page.locator('#vs-bloc-regles')).toContainText('Une production non recevable Lui mettre 0');
    await expect(page.locator('#vs-bloc-regles')).toContainText('Oui, une évaluation doit être réussie');
    await capture(page, 'q-cumulative-creee');

    await production(page, 'Travail', 50);
    await production(page, 'Examen', 50);
    await ecrire(page, 0, '50');
    await ecrire(page, 1, '25');   // 75 sur 100, mais l'examen est à 50 %, sous 60 : la note ne dépasse pas 55
    await expect(laNote(page)).toHaveText('55');
    await page.evaluate(() => window.VueSimple.aller('pratique'));
    await reglage(page, 'regles', () => repondre(page, 'evaluationAReussir', 'non'));
    await expect(ecran(page).locator('.vs-succes')).toBeVisible();
    await page.evaluate(() => window.VueSimple.aller('resultats'));
    await expect(laNote(page)).toHaveText('75');
    expect(erreurs).toEqual([]);
});

test('une pratique existante, sans règle écrite : l\'écran dit ce qu\'elle fait déjà, et enregistrer sans rien changer n\'écrit rien', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await choisir(page, 'cumulative');
    await repondreEtCreer(page);
    await page.evaluate(async () => {
        await modifierEtAnnoncer(cle('pratiquesConfigurables'), (l) => { const c = l.at(-1).configuration; delete c.sortNonRemis; delete c.sortCopieNonRecevable; return l; }, []);
    });
    await page.evaluate(() => window.VueSimple.aller('pratique'));
    await expect(page.locator('#vs-bloc-regles')).toContainText('Un travail non remis Il compte pour 0');
    const avant = JSON.stringify(await pratique(page));
    await reglage(page, 'regles', async () => capture(page, 'q-reglage-existante'));
    await expect(page.locator('#vs-bloc-regles [data-action="VueSimple.regler"]')).toBeVisible();
    expect(JSON.stringify(await pratique(page))).toBe(avant);
    await reglage(page, 'regles', () => repondre(page, 'sortNonRemis', 'ecarter'));
    await expect(ecran(page).locator('.vs-succes')).toBeVisible();
    await expect(page.locator('#vs-bloc-regles')).toContainText('Il sort du calcul');
    const apres = await pratique(page);
    expect(apres.configuration.sortNonRemis).toBe('ecarter');
    expect(apres.configuration.sortCopieNonRecevable).toBeUndefined();   // seule la réponse changée s'écrit
    expect(erreurs).toEqual([]);
});

test('hybride en niveaux ; par spécifications : le pourcentage est celui de la personne', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await choisir(page, 'hybride');
    await expect(ecran(page).locator('input:checked')).toHaveCount(0);
    await page.locator('input[name="vs-hybride-selection"][value="recents"]').check();
    await page.locator('#vs-hybride-nombre').fill('2');
    await repondre(page, 'inscription', 'niveaux');
    await expect(manque(page)).toContainText('l\'échelle');
    await capture(page, 'q-hybride');
    await repondreEtCreer(page, { sortCopieNonRecevable: 'ecarter' });
    await expect(page.locator('#vs-bloc-niveaux')).toBeVisible();
    const h = await pratique(page);
    expect(h.configuration).toMatchObject({ portfolio: { methodeSelection: 'recents', nombreARetenir: 2 }, sortCopieNonRecevable: 'ecarter' });
    expect(h.configuration.inscription).toBeUndefined();
    await page.locator('[data-action="VueSimple.changerModele"]').click();

    await choisir(page, 'alternative');
    await expect(ecran(page)).toContainText('la dénotation, se crée dans le parcours');
    await capture(page, 'q-alternative');
    await modele(page, 'SPE-simple');
    await expect(page.locator('#vs-q-seuilAcceptabilite')).toHaveValue('');
    await page.locator('#vs-q-seuilAcceptabilite').fill('40');
    await expect(manque(page)).toContainText('le pourcentage d\'une production acceptable');
    await page.locator('#vs-q-seuilAcceptabilite').fill('85');
    await expect(manque(page)).not.toContainText('acceptable');
    await capture(page, 'q-specifications');
    await repondreEtCreer(page);
    await expect(page.locator('#vs-bloc-regles')).toContainText('Une production est acceptable à partir de 85\u00a0%');
    expect((await pratique(page)).configuration.seuilAcceptable).toBe(85);
    await capture(page, 'q-specifications-creee');
    expect(erreurs).toEqual([]);
});

test('par standards, au téléphone : l\'échelle, le niveau qui compte et les poids ; l\'échelle se change tant que rien n\'est inscrit', async ({ page }) => {
    const erreurs = await ouvrir(page, 390);
    await choisir(page, 'alternative');
    await modele(page, 'par-standards');
    await page.locator('#vs-cibles-lignes').fill('Analyser\nRédiger');
    await page.locator('#vs-q-echelleId').selectOption('depart');
    await repondre(page, 'niveauRetenuCibles', 'recent');
    await repondre(page, 'poidsEgaux', 'non');
    await expect(page.locator('[data-champ="un-poids"]')).toHaveCount(2);
    await expect(manque(page)).toContainText('le poids de chaque cible');
    await page.locator('[data-champ="un-poids"]').nth(0).fill('2');
    await page.locator('[data-champ="un-poids"]').nth(1).fill('1');
    await repondreAuxQuestions(page);
    await expect(manque(page)).toHaveText('');
    expect(await debordement(page)).toBeLessThanOrEqual(0);
    await capture(page, 'q-standards-390');
    await page.locator('[data-action="VueSimple.creerParStandards"]').click();
    await expect(page.locator('#vs-bloc-cibles')).toBeVisible();
    expect((await donnees(page, 'ensemblesCibles')).at(-1).cibles.map((c) => [c.etiquette, c.poids])).toEqual([['Analyser', 2], ['Rédiger', 1]]);
    expect((await pratique(page)).configuration).toMatchObject({ niveauRetenu: 'recent', niveauSansDonnee: '0' });
    await expect(page.locator('#vs-bloc-echelle [data-action="VueSimple.regler"]')).toBeVisible();
    expect(await debordement(page)).toBeLessThanOrEqual(0);
    await capture(page, 'q-standards-creee-390');
    expect(erreurs).toEqual([]);
});
