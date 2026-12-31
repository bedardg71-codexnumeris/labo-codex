import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { repondreAuxQuestions, repondreEtCreer } from './harness/questions-de-la-pratique.js';

// =======================================================================
// « TES DÉMARCHES (ÉTAPE PAR ÉTAPE) » À L'ACCUEIL — 29 DÉCEMBRE 2026 (accueil unique, lots A et B)
// =======================================================================
// plans de travail/CADRAGE-2026-12-29-accueil-unique.md. Les fonctions pures ont leur banc Vitest
// (unit/accueil-demarches-2026-12-29.test.js) ; ce banc suit la démarche PAR L'INTERFACE, dans la vue étendue :
//   · sans démarche choisie, l'accueil d'avant ; elle s'ajoute et se retire dans la banque ;
//   · les quatre étapes ouvrent les écrans allégés, « Accueil » reste marqué, la vue de l'appareil n'est pas choisie ;
//   · le sélecteur « Vue concise » / « Vue détaillée » (↻ 30 déc. 2026), un écran à la fois ;
//   · la ligne des dates, puis le repli, l'agenda devant ;
//   · au rechargement ; anonymisé ; aux largeurs de l'iPad et d'un téléphone.
// Noms fictifs. Captures : CAPTURES_DEMARCHES=<dossier>.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const DOSSIER = process.env.CAPTURES_DEMARCHES || '';
const LISTE = '9990001, Albatros, Ada\n9990002, Baobab, Boréal';

async function ouvrir(page, largeur = 1180, clair = false) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('dialog', (d) => d.accept().catch(() => {}));
    // Le rappel de sauvegarde s'ouvre 1,5 s après un chargement avec des résultats et couvre la page : on le ferme par son bouton.
    await page.addLocatorHandler(page.locator('#overlay-backup-reminder.actif'), () => page.locator('#modal-backup-reminder .modal-fermer').click());
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c); window.afficherSection('accueil'); }, clair);
    return erreurs;
}
const capture = async (page, nom) => { if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, nom + '.png'), fullPage: true }); };
const demarche = (page) => page.locator('[data-demarche="construire-une-note"]');
const etape = (page, n) => page.locator('.aud-etape').nth(n);
const actif = (page) => page.locator('.navigation-principale button.actif');
const geste = (page, nom) => page.getByRole('button', { name: nom, exact: true }).locator('visible=true').first();
const range = (page) => page.evaluate(() => db.getSync('demarchesAccueil', null));

async function ajouterLaDemarche(page) {
    await page.locator('[data-to="reglage"]').click();
    await page.locator('.aud-puce[data-param="construire-une-note"]').click();
    await page.locator('[data-to="reglage"]').click();
}

async function collerLaListe(page) {
    await etape(page, 0).getByRole('button').click();
    await page.locator('#vs-liste').fill(LISTE);
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
}

async function creerLaPratique(page) {
    await page.locator('#simple-pratique-contenu').getByText('Choisir l’alternative').click();
    await page.getByText('Choisir les standards').click();
    await page.locator('#simple-pratique-contenu textarea').first().fill('Analyser un texte\nRédiger');
    await repondreAuxQuestions(page);
    await page.getByText('Créer ma pratique').click();
    await expect(page.locator('#vs-bloc-cibles')).toBeVisible();
}

const auClicDeLaBarre = (page, onglet) => page.locator(`.navigation-principale button[data-onglet="${onglet}"]`).click();

/** Les dates, comme le Cadre les range : le trimestre a commencé il y a trois semaines. */
const poserLesDates = (page) => page.evaluate(() => {
    const jour = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
    const cadre = db.getSync(cle('cadreCalendrier'), {}) || {};
    window.sauvegarderDonneesSelonMode('cadreCalendrier', Object.assign({}, cadre, { dateDebut: jour(-21), finCours: jour(84) }));
    window.afficherSection('accueil');
});

const jourDans = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
async function saisirLesDates(page, debut, finCours, fin) {
    for (const [champ, n] of [['dateDebut', debut], ['finCours', finCours], ['finTrimestre', fin]]) {
        await page.locator('#vs-date-' + champ).fill(jourDans(n));
        await page.locator('#vs-date-' + champ).dispatchEvent('change');
    }
}
const suivante = (page) => page.locator('.vs-suite button:visible');
const pleins = (page, ecran) => page.locator(`#simple-${ecran}-contenu .btn-principal:visible`);
const cadre = (page) => page.evaluate(() => db.getSync(cle('cadreCalendrier'), null));

test('les dates se posent avec la liste, à la création de la classe : le trimestre est celui de la date de début', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await ajouterLaDemarche(page);
    await etape(page, 0).getByRole('button').click();
    await expect(page.locator('.vs-dates')).toBeVisible();
    await page.locator('#vs-liste').fill(LISTE);
    const poser = async (dates) => { for (const [c, v] of Object.entries(dates)) await page.locator('#vs-date-' + c).fill(v); };
    await capture(page, 'classe-creation');

    // dans le désordre : rien ne naît
    await poser({ dateDebut: '2031-05-21', finCours: '2031-01-20', finTrimestre: '2031-06-01' });
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#vs-dates-retour')).toContainText('Ces dates ne se suivent pas');
    expect(await page.evaluate(() => (db.getSync('trimestres', []) || []).length)).toBe(0);

    await poser({ dateDebut: '2031-01-20', finCours: '2031-05-09', finTrimestre: '2031-05-23' });
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    expect(await page.evaluate(() => db.getSync('trimestreActif', null))).toBe('h2031');
    expect(await cadre(page)).toMatchObject({ dateDebut: '2031-01-20', finCours: '2031-05-09', finTrimestre: '2031-05-23' });
    expect(await page.evaluate(() => Object.keys(db.getSync(cle('calendrierComplet'), {}) || {}).length)).toBeGreaterThan(100);
    await expect(page.locator('#vs-date-finCours')).toHaveValue('2031-05-09');
    expect(erreurs).toEqual([]);
});

test('une date changée s’enregistre comme au Cadre, et garde le reste du cadre ; dans le désordre, rien ne s’écrit', async ({ page }) => {
    await ouvrir(page);
    await ajouterLaDemarche(page);
    await collerLaListe(page);
    await page.evaluate(() => window.sauvegarderDonneesSelonMode('cadreCalendrier', { remiseNotes: '2031-06-02' }));
    await page.locator('#vs-date-dateDebut').fill('2031-01-20');
    await page.locator('#vs-date-dateDebut').dispatchEvent('change');
    await expect(page.locator('#vs-dates-retour')).toHaveText('Il faut les trois dates pour montrer ton agenda.');
    await page.locator('#vs-date-finCours').fill('2030-05-09');
    await page.locator('#vs-date-finCours').dispatchEvent('change');
    await expect(page.locator('#vs-dates-retour')).toContainText('Ces dates ne se suivent pas');
    expect(await cadre(page)).toMatchObject({ dateDebut: '2031-01-20', finCours: '', remiseNotes: '2031-06-02' });
    // le Cadre, ouvert ensuite, montre la même date
    await geste(page, 'Vue détaillée').click();
    await expect(page.locator('#v2-debutTrimestre')).toHaveValue('2031-01-20');
    await expect(page.locator('#v2-remiseNotes')).toHaveValue('2031-06-02');
});

test('cumulative : le premier résultat inscrit coche « Résultats » et remplit « Étape suivante » sans quitter l’écran ; vidé, il les rend', async ({ page }) => {
    const erreurs = await ouvrir(page, 820, true);
    await ajouterLaDemarche(page);
    await collerLaListe(page);
    await suivante(page).click();
    await page.getByText('Choisir la cumulative').click();
    await repondreEtCreer(page);
    await suivante(page).click();
    await page.locator('#vs-tableau-hote [data-action="VueSimple.ouvrirProduction"]').first().click();
    await expect(suivante(page)).toHaveCount(0);   // le formulaire a son bouton plein
    await page.locator('#vs-production-nom').fill('Test de connaissance');
    await page.locator('#vs-production-points').fill('10');
    await page.locator('[data-action="VueSimple.ajouterProduction"]').click();
    const maillon = page.locator('#simple-resultats-contenu .vs-chaine .bc-etape').nth(2);
    await expect(suivante(page)).toHaveClass(/btn-neutre/);
    await expect(maillon).not.toHaveClass(/bc-complet/);

    const caseVide = page.locator('#vs-tableau-hote .tn-case').first();
    await caseVide.focus();
    await page.keyboard.type('7');
    await page.keyboard.press('Enter');
    await expect(maillon).toHaveClass(/bc-complet/);
    await expect(suivante(page)).toHaveClass(/btn-principal/);
    await capture(page, 'resultat-inscrit');

    await page.locator('#tn-annuler').click();
    await expect(maillon).not.toHaveClass(/bc-complet/);
    await expect(suivante(page)).toHaveClass(/btn-neutre/);
    expect(erreurs).toEqual([]);
});

test('sans démarche choisie, l’accueil d’avant ; elle s’ajoute et se retire dans la banque, et reste au rechargement', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await expect(page.locator('#aud')).toHaveCount(0);
    await expect(page.locator('.auj-agenda')).toHaveCount(1);
    expect(await range(page)).toBeNull();

    await page.locator('[data-to="reglage"]').click();
    const puce = page.locator('.aud-puce[data-param="construire-une-note"]');
    await expect(puce).toHaveAttribute('aria-pressed', 'false');
    await capture(page, 'banque');
    await puce.click();
    await expect(puce).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.aud-nom')).toBeFocused();   // ↻ 30 déc. 2026 : la page mène à la démarche ajoutée
    await expect(page.locator('#auj-to')).toHaveClass(/auj-to--reglage/);
    expect(await range(page)).toEqual({ version: 1, cartes: ['construire-une-note'] });
    await page.locator('[data-to="reglage"]').click();

    await expect(page.locator('#aud-titre')).toHaveText('Tes démarches (étape par étape)');
    await expect(page.locator('.aud-etape')).toHaveCount(4);
    await expect(etape(page, 0)).toHaveClass(/aud-etape--ici/);
    await expect(page.locator('.aud-etape .btn-principal')).toHaveCount(1);
    await expect(page.locator('.auj-agenda')).toHaveCount(0);   // aucune date : la démarche prend la place de la semaine
    await expect(page.locator('.aud-dates')).toHaveCount(0);

    await page.evaluate(() => db.flush());
    await page.reload();
    await attendreApplication(page);
    await expect(page.locator('.aud-etape')).toHaveCount(4);

    await page.locator('[data-to="reglage"]').click();
    await puce.click();
    await expect(page.locator('#aud')).toHaveCount(0);
    await expect(page.locator('.auj-agenda')).toHaveCount(1);
    expect(erreurs).toEqual([]);
});

test('le « − » retire une démarche pendant qu’on personnalise, comme un outil ; « Annuler » la remet', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await ajouterLaDemarche(page);
    const moins = page.getByRole('button', { name: 'Retirer Construire une note' });
    const annuler = page.locator('#auj-to [data-to="annuler"]');
    const choisie = { version: 1, cartes: ['construire-une-note'] };
    await expect(moins).toBeHidden();   // hors de la personnalisation : aucun retrait par accident

    await page.locator('[data-to="reglage"]').click();
    await expect(moins).toBeVisible();
    const boite = await moins.boundingBox();
    expect(Math.min(boite.width, boite.height), 'cible de 44 px').toBeGreaterThanOrEqual(44);
    // La ligne qui relie les étapes commence juste sous l'arrondi des cartes (Grégoire, 30 déc. 2026).
    const sousLArrondi = await page.evaluate(() => {
        const e = document.querySelectorAll('.aud-etape')[1];
        return e.clientTop + parseFloat(getComputedStyle(e, '::before').top) - parseFloat(getComputedStyle(e).borderTopLeftRadius);
    });
    expect(sousLArrondi).toBeGreaterThanOrEqual(0);
    expect(sousLArrondi).toBeLessThan(3);
    await expect(annuler).toBeDisabled();
    await capture(page, 'moins');

    await moins.click();
    await expect(page.locator('#aud')).toHaveCount(0);
    expect((await range(page)).cartes).toEqual([]);
    await expect(page.locator('.auj-to-avis')).toHaveText('Construire une note : retirée');
    await expect(page.locator('.aud-puce[data-param="construire-une-note"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-to="reglage"]')).toBeFocused();

    // « Annuler » défait les gestes du dernier au premier, outils et démarches mêlés.
    const outils = page.locator('#auj-to .auj-to-case:not(.auj-to-case--recente)');
    const combien = await outils.count();
    await outils.first().locator('.auj-to-pastille').click();
    await expect(outils).toHaveCount(combien - 1);
    await annuler.click();
    await expect(outils).toHaveCount(combien);
    await expect(page.locator('#aud')).toHaveCount(0);
    await annuler.click();
    await expect(page.locator('.aud-nom')).toBeInViewport();
    await expect(moins).toBeVisible();
    await expect(annuler).toBeDisabled();
    expect(await range(page)).toEqual(choisie);

    await page.locator('[data-to="reglage"]').click();
    await expect(moins).toBeHidden();
    expect(erreurs).toEqual([]);
});

test('ajoutée, la démarche vient à l’écran ; retirée, la banque reste sous le doigt', async ({ page }) => {
    await ouvrir(page);
    await ajouterLaDemarche(page);
    await collerLaListe(page);
    await poserLesDates(page);   // des dates, pas de pratique : la démarche se tient AU-DESSUS de la semaine
    await expect(page.locator('.auj-agenda')).toBeVisible();
    await page.locator('[data-to="reglage"]').click();
    const puce = page.locator('.aud-puce[data-param="construire-une-note"]');
    const haut = () => puce.evaluate((n) => n.getBoundingClientRect().top);
    const sousLeDoigt = async () => {
        await puce.evaluate((n) => window.scrollBy(0, n.getBoundingClientRect().top - 500));
        const avant = await haut();
        await puce.evaluate((n) => n.click());
        return avant;
    };
    // Retirée : la puce touchée ne bouge pas.
    const avant = await sousLeDoigt();
    await expect(page.locator('#aud')).toHaveCount(0);
    expect(Math.abs((await haut()) - avant)).toBeLessThan(40);   // l'en-tête peut se resserrer (32 px)
    // Ajoutée (Grégoire, 30 déc. 2026) : son titre et sa première étape sont à l'écran, sous l'en-tête collé.
    await sousLeDoigt();
    await expect(page.locator('#aud-titre')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.aud-etape').first()).toBeInViewport();
    const cache = await page.evaluate(() => { const r = document.getElementById('aud-titre').getBoundingClientRect(); return !document.elementFromPoint(r.left + 5, r.top + r.height / 2).closest('#aud'); });
    expect(cache, 'sous l’en-tête').toBe(false);
});

test('de la liste à la note : les écrans allégés sous la barre complète, le passage et le retour, puis le repli', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await ajouterLaDemarche(page);
    await capture(page, 'depart');

    // 1. Listes
    await collerLaListe(page);
    await expect(actif(page)).toHaveAttribute('data-onglet', 'accueil');
    expect(await page.evaluate(() => localStorage.getItem('laboCodex.vue'))).toBeNull();
    const chaine = page.locator('#simple-classe-contenu .vs-chaine .bc-etape');
    await expect(chaine).toHaveCount(4);
    await expect(chaine.nth(0)).toHaveClass(/bc-ouvert/);
    await expect(chaine.nth(0)).toHaveClass(/bc-complet/);
    await expect(pleins(page, 'classe')).toHaveText(['Étape suivante : ta pratique de notation']);
    await capture(page, 'classe');
    await geste(page, 'Vue détaillée').click();
    await expect(page.locator('#calendrier-trimestre')).toBeVisible();
    await expect(page.locator('#calendrier-trimestre > .vc-tete .vs-chaine .bc-etape')).toHaveCount(4);
    await capture(page, 'classe-complet');
    await geste(page, 'Vue concise').click();
    await expect(page.locator('#simple-classe-contenu')).toBeVisible();
    await expect(page.locator('.sous-section > .vc-tete')).toHaveCount(0);

    // sorti de la vue détaillée par sa barre, la chaîne ne suit plus
    await geste(page, 'Vue détaillée').click();
    await expect(page.locator('#calendrier-trimestre > .vc-tete .vs-chaine .bc-etape')).toHaveCount(4);
    await page.locator('.sous-navigation').getByText('Calendrier', { exact: true }).click();
    await expect(page.locator('.sous-section > .vc-tete')).toHaveCount(0);
    // la démarche rouvre la dernière vue choisie : la détaillée, avec sa chaîne ; puis la concise, choisie à son tour
    await page.evaluate(() => VueSimple.aller('classe'));
    await expect(page.locator('#calendrier-trimestre > .vc-tete .bc-etape')).toHaveCount(4);
    await geste(page, 'Vue concise').click();
    await expect(page.locator('#simple-classe-contenu')).toBeVisible();

    // 2. La pratique, par « Étape suivante » ; la vue détaillée ouvre SA fiche
    await suivante(page).click();
    await creerLaPratique(page);
    await expect(pleins(page, 'pratique')).toHaveText(['Étape suivante : tes résultats']);
    await page.locator('#vs-bloc-cibles .vs-regler').click();   // un réglage ouvert a son bouton plein : la suite s'efface
    await expect(suivante(page)).toHaveCount(0);
    await geste(page, 'Annuler').click();
    await expect(suivante(page)).toHaveCount(1);
    await expect(page.locator('#simple-pratique-contenu')).not.toContainText(/vue étendue|vue simple/);
    await capture(page, 'pratique');
    await geste(page, 'Vue détaillée').click();
    await expect(page.locator('#conception-pratiques-notation')).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.getElementById('conception-pratiques-notation').innerText.includes('Informations de base'))).toBe(true);
    await expect(page.locator('#conception-pratiques-notation > .vc-tete .vs-chaine .bc-etape')).toHaveCount(4);
    await capture(page, 'pratique-complet');
    await geste(page, 'Vue concise').click();
    await expect(page.locator('#vs-bloc-cibles')).toBeVisible();

    // 3. Les résultats : un seul tableau, dans l'écran affiché
    await suivante(page).click();
    await expect(page.locator('#vs-tableau-hote')).toContainText('Albatros');
    await capture(page, 'resultats');
    await geste(page, 'Vue détaillée').click();
    await expect(page.locator('#tableau-notation-hote')).toContainText('Albatros');
    await expect(page.locator('#vs-tableau-hote')).toBeEmpty();
    await geste(page, 'Vue concise').click();
    await expect(page.locator('#vs-tableau-hote')).toContainText('Albatros');
    // quitté par la barre du haut, l'écran allégé rend le tableau
    await auClicDeLaBarre(page, 'accueil');
    await expect(page.locator('#vs-tableau-hote')).toBeEmpty();
    await expect(page.locator('#auj-racine')).toBeVisible();

    // La liste et la pratique sont réglées, sans dates : la ligne, la démarche ouverte, pas d'agenda
    await expect(page.locator('.aud-dates')).toContainText('Pose les dates de ton trimestre pour voir ton agenda ici.');
    await expect(page.locator('.aud-etape--faite')).toHaveCount(2);
    await expect(etape(page, 2)).toHaveClass(/aud-etape--ici/);
    await expect(page.locator('.aud-pli')).toHaveCount(0);
    await capture(page, 'sans-dates');
    await geste(page, 'Poser les dates').click();
    await expect(page.locator('#simple-classe-contenu')).toBeVisible();
    await expect(page.locator('#vs-date-dateDebut')).toBeFocused();
    await capture(page, 'poser-les-dates');

    // Les dates posées à l'écran : l'agenda devant, la démarche repliée dessous
    await saisirLesDates(page, -21, 84, 100);
    await expect(page.locator('#vs-dates-retour')).toHaveText('Dates enregistrées.');
    await capture(page, 'dates-posees');
    await auClicDeLaBarre(page, 'accueil');
    await expect(demarche(page)).toHaveClass(/aud-demarche--repliee/);
    expect(await page.evaluate(() => !!(document.querySelector('.auj-agenda').compareDocumentPosition(document.getElementById('aud')) & 4))).toBe(true);
    await capture(page, 'repliee');
    await geste(page, 'Voir les étapes').click();
    await expect(page.locator('.aud-etape')).toHaveCount(4);
    await expect(page.locator('.aud-pli')).toBeFocused();
    await expect(page.locator('.aud-pli')).toHaveAttribute('aria-expanded', 'true');
    await geste(page, 'Replier').click();
    await expect(page.locator('.aud-etape')).toHaveCount(0);
    await geste(page, 'Ouvrir le tableau').click();
    await expect(page.locator('#vs-tableau-hote')).toContainText('Albatros');

    // 4. La note
    await expect(suivante(page)).toHaveText('Étape suivante : ta note finale');
    await suivante(page).click();
    await expect(suivante(page)).toHaveCount(0);
    await expect(page.locator('#simple-note-contenu')).toContainText('Albatros');
    await capture(page, 'note');
    expect(await range(page)).toEqual({ version: 1, cartes: ['construire-une-note'] });   // déplier ne s'écrit pas
    expect(erreurs).toEqual([]);
});

test('anonymisé, aucun écran de la démarche ne montre un nom', async ({ page }) => {
    await ouvrir(page);
    await ajouterLaDemarche(page);
    await collerLaListe(page);
    await page.locator('#simple-classe-contenu .vs-chaine .bc-etape').nth(1).click();
    await creerLaPratique(page);
    const nomme = (ecran) => page.locator(`#simple-${ecran}-contenu`).innerText().then((t) => /Albatros|Baobab/.test(t));
    for (const ecran of ['resultats', 'note']) {
        await page.evaluate((e) => VueSimple.aller(e), ecran);
        await expect.poll(() => nomme(ecran)).toBe(true);
    }
    await page.locator('#btn-toggle-anonymisation-nav').click();
    await expect.poll(() => page.evaluate(() => window.estModeAnonymisation())).toBe(true);
    await expect.poll(() => nomme('note')).toBe(false);   // l'écran affiché, sans le quitter
    for (const ecran of ['classe', 'resultats', 'note']) {
        await page.evaluate((e) => VueSimple.aller(e), ecran);
        expect(await nomme(ecran), ecran).toBe(false);
    }
});

for (const [largeur, clair] of [[1180, true], [820, false], [820, true], [390, true]]) {
    test(`rien ne déborde à ${largeur} px (${clair ? 'clair' : 'sombre'}), cibles de 44 px`, async ({ page }) => {
        await ouvrir(page, largeur, clair);
        const deborde = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        const petites = (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5).map((b) => b.textContent.trim()), sel);
        const avant = await deborde();
        await ajouterLaDemarche(page);
        await capture(page, `depart-${largeur}-${clair ? 'clair' : 'sombre'}`);
        expect(await deborde()).toBeLessThanOrEqual(avant);
        await collerLaListe(page);
        await page.locator('#simple-classe-contenu .vs-chaine .bc-etape').nth(1).click();
        await creerLaPratique(page);
        await capture(page, `pratique-${largeur}-${clair ? 'clair' : 'sombre'}`);
        expect(await petites('#simple-pratique-contenu .vs-chaine button, .vc-selecteur button')).toEqual([]);
        await poserLesDates(page);
        await expect(demarche(page)).toHaveClass(/aud-demarche--repliee/);
        await capture(page, `repliee-${largeur}-${clair ? 'clair' : 'sombre'}`);
        expect(await deborde()).toBeLessThanOrEqual(avant);
        expect(await petites('#aud button')).toEqual([]);
    });
}
