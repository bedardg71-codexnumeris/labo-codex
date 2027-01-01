import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { commencerParLaNote } from './harness/etapes.js';
import { attendreApplication } from './harness/attendre-application.js';
import { repondreAuxQuestions, repondreEtCreer } from './harness/questions-de-la-pratique.js';
import { immobile } from './harness/classe-de-banc.js';
import { fichiersEnBaseSousWebkit } from './harness/fichiers-en-base-webkit.js';

// =======================================================================
// SE CONFIGURER DU DÉBUT À LA FIN — 30 DÉCEMBRE 2026 (1.318, vérifications A1 à A4)
// =======================================================================
// Une Luciole vide, puis classe, horaire, pratique, grille, production, cartouche, réception, évaluation et note, par les
// seules démarches de l'accueil. La note attendue est calculée à la main, dans chaque essai. Noms fictifs.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const LISTE = '2412001\tTremblay\tAlice\n2412002\tGagnon-Roy\tBéatrice\n2412003\tNguyen\tCarl';
const bouton = (ou, nom) => ou.getByRole('button', { name: nom, exact: true });
const bloc = (page, id) => page.locator(`[data-demarche="${id}"]`);
const suite = (ou) => ou.getByRole('button', { name: /^Étape suivante/ });
const donnees = (page, k) => page.evaluate((n) => db.getSync(cle(n), null), k);
const accueil = (page) => page.evaluate(() => window.afficherSection('accueil'));

async function ouvrir(page) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    const rappel = page.locator('#overlay-backup-reminder.actif');
    await page.addLocatorHandler(rappel, () => rappel.getByRole('button', { name: 'Plus tard' }).click());
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));   // une première visite, comme la vit un·e collègue
    await page.clock.setFixedTime(new Date('2027-01-05T10:00:00'));
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await fichiersEnBaseSousWebkit(page);
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    await commencerParLaNote(page);   // ↻ 31 déc. 2026 : l'espace vide s'ouvre sur « Débuter avec Luciole » ; ce banc juge « Construire une note »
    // Les autres démarches s'ajoutent par « Personnaliser ».
    await page.getByRole('button', { name: 'Personnaliser' }).click();
    for (const nom of ['Mettre ta classe en place', 'Construire une grille', 'Construire une cartouche', 'Préparer une production', 'Recevoir les productions']) {
        await page.getByRole('button', { name: new RegExp(nom) }).filter({ hasText: 'Ajouter' }).click();
    }
    await bouton(page, 'Terminé').click();
    return erreurs;
}

async function classeEtHoraire(page) {
    await bouton(bloc(page, 'mettre-ta-classe-en-place'), 'Coller ma liste').click();
    const e = page.locator('#section-demarche-classe');
    await e.locator('#vs-nom-cours').fill('Littérature québécoise');
    for (const [c, d] of [['dateDebut', '2027-01-20'], ['finCours', '2027-05-14'], ['finTrimestre', '2027-05-28']]) await e.locator('#vs-date-' + c).fill(d);
    await e.locator('#vs-liste').fill(LISTE);
    await bouton(e, 'Créer ma classe').click();
    await expect(e.locator('.vs-succes')).toHaveText('Classe créée : 3 étudiant·es.');
    await suite(e).click();
    await page.locator('#dc-jour-0').selectOption('Mercredi');
    await page.locator('#dc-debut-0').fill('08:00');
    await page.locator('#dc-fin-0').fill('09:50');
    // L'en-tête se rouvre après le retour en haut de page : le bouton descendait de 32 px entre l'appui et le lever (1 fois sur 71).
    await immobile(page, '[data-action="DemarcheClasse.enregistrerHoraire"]');
    await bouton(e, 'Enregistrer l’horaire').click();
    await expect(e).toContainText('Mercredi, 08:00 à 09:50');
}

const PRATIQUES = {
    cumulative: async (page) => { await bouton(page, 'Choisir la cumulative').click(); await repondreEtCreer(page); },
    hybride: async (page) => {
        await bouton(page, 'Choisir l’hybride').click();
        await page.locator('#vs-hybride-reprise').check();
        await repondreEtCreer(page);
        await expect(page.locator('#vs-hybride-creer')).toHaveCount(0);
    },
    standards: async (page) => {
        await bouton(page, 'Choisir l’alternative').click();
        await page.locator('[data-action="VueSimple.choisirModele"][data-param="par-standards"]').click();
        await page.locator('#vs-cibles-lignes').fill('Dégager le propos\nAppuyer une idée');
        await repondreAuxQuestions(page);
        await page.locator('[data-action="VueSimple.creerParStandards"]').click();
    },
    specifications: async (page) => {
        await bouton(page, 'Choisir l’alternative').click();
        await page.locator('[data-action="VueSimple.choisirModele"][data-param="SPE-simple"]').click();
        await repondreEtCreer(page);
    }
};

async function grilleEtProduction(page, nom) {
    await accueil(page);
    await bouton(bloc(page, 'preparer-une-production'), 'Commencer').click();
    let e = page.locator('#demarche-production-contenu');
    await page.locator('#dp-nom').fill('Analyse 1');
    await page.locator('#dp-nom').press('Tab');
    // Par spécifications, seuls les types de la pratique : « Travail écrit » n'entrerait ni au tableau ni dans la note.
    const types = (await page.locator('#dp-type option').allInnerTexts()).slice(1);
    if (nom === 'specifications') { expect(types).toEqual(['Projet', 'Examen']); await expect(e).toContainText('eux seuls entrent dans la note'); }
    else expect(types.length).toBeGreaterThan(5);
    await page.locator('#dp-type').selectOption({ index: nom === 'specifications' ? 1 : 2 });
    if (nom === 'standards') for (const cible of ['Dégager le propos', 'Appuyer une idée']) await e.getByLabel(new RegExp(cible)).check();
    const poids = page.locator('#dp-ponderation');
    if (await poids.count()) { await poids.fill('40'); await poids.blur(); }
    await suite(e).click();
    await bouton(e, 'Écrire mes consignes').click();
    await page.locator('#dp-objectif').fill('Dégager le propos d’un poème.');
    await page.locator('#dp-tache').fill('Rédige une analyse.');
    await suite(e).click();
    await page.locator('#dp-date0').fill('2027-02-10');
    await page.locator('#dp-transmis0').check();
    await expect(e).toContainText('Analyse 1 est prête.');

    await accueil(page);
    await bouton(bloc(page, 'construire-une-grille'), 'Commencer').click();
    e = page.locator('#demarche-grille-contenu');
    await bouton(e, 'Écrire mes critères').click();
    await page.locator('#dg-nom').fill('Grille d’analyse');
    await page.locator('[data-dg-critere="0"]').fill('Compréhension');
    await bouton(e, '+ Ajouter un critère').click();
    await page.locator('[data-dg-critere="1"]').fill('Structure');
    await bouton(e, 'Créer ma grille').click();
    for (const [i, p] of ['60', '40'].entries()) { await page.locator('#dg-poids-' + i).fill(p); await page.locator('#dg-poids-' + i).press('Tab'); }
    await expect(page.locator('#dg-total')).toHaveText(/100\s%$/);
    await suite(e).click();
    await e.getByLabel(/Analyse 1/).check();
    await expect(bouton(e, 'Revenir à l’accueil')).toBeVisible();
}

async function cartouche(page) {
    await accueil(page);
    await bouton(bloc(page, 'construire-une-cartouche'), 'Choisir la production').click();
    const e = page.locator('#demarche-cartouche-contenu');
    await e.getByLabel(/Analyse 1/).check();
    const echelle = page.locator('#dc-echelle');
    if (await echelle.isVisible()) await echelle.selectOption({ index: 1 });
    await suite(e).click();
    await bouton(e, 'Écrire mes commentaires').click();
    for (let i = 0; i < await page.locator('[id^="dc-t"]').count(); i++) await page.locator('#dc-t' + i).fill('Mot ' + i);
    await suite(e).click();
    await bouton(e, 'Associer à Analyse 1').click();
    await expect(e).toContainText('est associée à Analyse 1.');
}

async function recevoirEtEvaluer(page, niveaux, aussitot) {
    await page.clock.setFixedTime(new Date('2027-02-12T10:00:00'));
    await page.reload();
    await attendreApplication(page);
    await bouton(bloc(page, 'recevoir-les-productions'), 'Commencer').click();
    const e = page.locator('#demarche-recevoir-contenu');
    await page.locator('#dr-production').selectOption({ label: 'Analyse 1' });
    const dt = await page.evaluateHandle(async () => {
        const d = new DataTransfer();
        for (const nom of ['Tremblay_Alice_2412001.png', 'Gagnon-Roy_Beatrice_2412002.png', 'Nguyen_Carl_2412003.png']) {
            const c = document.createElement('canvas'); c.width = 300; c.height = 400;
            const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 300, 400); x.fillStyle = '#000'; x.fillText(nom, 20, 40);
            d.items.add(new File([await new Promise((ok) => c.toBlob(ok, 'image/png'))], nom, { type: 'image/png' }));
        }
        return d;
    });
    await page.dispatchEvent('#dr-zone', 'drop', { dataTransfer: dt });
    await bouton(e, 'Importer 3 productions').click();
    await bouton(page, 'Oui, importer').click();
    await expect(e).toContainText('3 productions reçues sur 3', { timeout: 15000 });
    await suite(e).click();
    for (const [nom, notes] of Object.entries(niveaux)) {
        if (aussitot) await page.evaluate(() => { window.__retenus = []; });
        await e.getByRole('button', { name: new RegExp('^Évaluer.*' + nom) }).click();
        const choix = page.locator('select[id^="eval_CR_"]');
        await expect(choix).toHaveCount(2, { timeout: 15000 });
        await expect(page.locator('#travaux-palette-eval-droite')).toBeVisible();
        if (aussitot) await aussitot(choix.first(), notes[0], nom);
        await palettePosee(page);
        for (const [i, n] of notes.entries()) await choix.nth(i).selectOption(n);
        await page.locator('#btnVerrouillerEvaluation').click();
        await expect.poll(async () => ((await donnees(page, 'evaluationsSauvegardees')) || []).filter((x) => x.verrouillee).length).toBe(Object.keys(niveaux).indexOf(nom) + 1);
        await page.locator('.dg-tete .bc-etape').nth(2).click();
    }
}

/** La production s'ouvre, puis la palette se redessine : on choisit une fois les mêmes menus en place depuis 600 ms, comme une personne. */
async function palettePosee(page) {
    await page.evaluate(() => { window.__menus = null; });
    await page.waitForFunction(() => {
        const vus = [...document.querySelectorAll('select[id^="eval_CR_"]')];
        const m = window.__menus;
        if (!m || vus.length !== m.vus.length || vus.some((x, i) => x !== m.vus[i])) { window.__menus = { vus, depuis: performance.now() }; return false; }
        return vus.length === 2 && performance.now() - m.depuis > 600;
    });
}

async function notes(page) {
    await accueil(page);
    await page.evaluate(() => { window.VueSimple.aller('note'); });
    const rangees = page.locator('#section-simple-note .vs-notes tbody tr');
    await expect(rangees).toHaveCount(3);
    return Object.fromEntries((await rangees.evaluateAll((l) => l.map((r) => [...r.cells].map((c) => c.innerText.trim())))).map((r) => [r[0], r.slice(1).join(' | ')]));
}

const attendre = async (page, attendu) => {
    const lues = await notes(page);
    expect(Object.fromEntries(Object.keys(attendu).map((n) => [n, parseFloat(lues[n].replace(',', '.'))]))).toEqual(attendu);
};

/* La grille : Compréhension 60 %, Structure 40 %. Alice M et E : 0,6 × 75 + 0,4 × 100 = 85 ; Béatrice E et E : 100 ; Carl I et D : 0,6 × 40 + 0,4 × 60 = 48. */
const enPourcentage = (page) => attendre(page, { 'Alice Tremblay': 85, 'Béatrice Gagnon-Roy': 100, 'Carl Nguyen': 48 });

const FINS = {
    cumulative: enPourcentage,
    hybride: enPourcentage,
    /* Les niveaux inscrits, de 0 à 4, valent 0, 25, 50, 75 et 100. Béatrice 4 et 4 : 100 ; Carl 1 et 2 : 37,5 ; Alice 4 et 3 : 87,5. */
    standards: async (page) => {
        const e = page.locator('#demarche-recevoir-contenu');
        await expect(e).toContainText('la note vient des niveaux que tu inscris pour tes cibles');
        await expect(e).not.toContainText('elle compte alors dans la note');
        await bouton(e, 'Inscrire les niveaux').click();
        await expect(page.locator('#tableau-notation-hote .tc-case').first()).toBeVisible();
        await page.evaluate(() => window.VueSimple.aller('resultats'));
        for (const [rang, niveau] of [4, 4, 1, 2, 4, 3].entries()) {
            await page.locator('#vs-tableau-hote .tc-case').nth(rang).click();
            await page.locator('.tc-fenetre .tc-niveau').nth(niveau).click();
            await page.locator('.tc-fenetre [data-tc="inscrire-simple"]').click();
            await expect(page.locator('.tc-fenetre')).toHaveCount(0);
        }
        await attendre(page, { 'Alice Tremblay': 87.5, 'Béatrice Gagnon-Roy': 100, 'Carl Nguyen': 37.5 });
    },
    /* « Réussite » (70) demande un projet et un examen acceptables. Alice et Béatrice ont les deux ; Carl n'en a aucun. */
    specifications: async (page) => {
        await page.evaluate(() => window.VueSimple.aller('resultats'));
        const tableau = page.locator('#section-simple-resultats');
        await expect(tableau.locator('.tn-repere')).toContainText('Projet : 1, Examen : 1');
        await expect(tableau.locator('[data-sans-type]')).toHaveCount(0);
        await bouton(tableau, '+ Production').first().click();
        await page.locator('#vs-production-nom').fill('Examen 1');
        await page.locator('#vs-production-date').fill('2027-02-11');
        await page.locator('#vs-production-type').selectOption({ label: 'Examen' });
        await page.locator('[data-action="VueSimple.ajouterProduction"]').click();
        await expect(tableau.locator('.tn-tableau thead')).toContainText('Examen 1');
        const examen = (await donnees(page, 'productions')).find((p) => p.titre === 'Examen 1').id;
        for (const [da, touche] of [['2412001', 'a'], ['2412002', 'a'], ['2412003', 'n']]) {
            await tableau.locator(`.tn-case[data-da="${da}"][data-production="${examen}"]`).focus();
            await page.keyboard.press(touche);
        }
        await attendre(page, { 'Alice Tremblay': 70, 'Béatrice Gagnon-Roy': 70, 'Carl Nguyen': NaN });

        // Une production d'un type que la pratique ne compte pas (la fiche complète l'accepte) : le tableau la nomme.
        await page.evaluate(async (id) => {
            const liste = db.getSync(cle('productions'), []);
            liste.find((p) => p.id === id).type = 'travail';
            await db.set(cle('productions'), liste);
            window.VueSimple.aller('resultats');
        }, examen);
        await expect(tableau.locator('[data-sans-type]')).toContainText('Cette production n’entre pas dans la note : « Examen 1 »');
    }
};

for (const [nom, choisir] of Object.entries(PRATIQUES)) {
    test(`${nom} : de la liste à la note, par les démarches`, async ({ page }) => {
        test.setTimeout(120000);
        const erreurs = await ouvrir(page);
        await classeEtHoraire(page);
        const entete = page.locator('#selectGroupeCoursHeader');
        await expect(entete).toContainText('Littérature québécoise · gr. ');
        await expect(entete).toContainText('Mer 08:00');   // l'horaire, sans attendre un rechargement
        await expect(entete).not.toContainText('COURS_');
        await accueil(page);
        await bouton(bloc(page, 'construire-une-note'), 'Choisir ma pratique').click();
        await choisir(page);
        await grilleEtProduction(page, nom);
        await cartouche(page);
        expect((await donnees(page, 'productions'))[0].echelleId, 'la production a son échelle').toBeTruthy();
        await recevoirEtEvaluer(page, { Tremblay: ['M', 'E'], 'Gagnon-Roy': ['E', 'E'], Nguyen: ['I', 'D'] });
        await FINS[nom](page);
        expect(erreurs).toEqual([]);
    });
}

test('un niveau choisi aussitôt la grille affichée : refusé tant que la copie n’est pas posée, jamais effacé', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = await ouvrir(page);
    await classeEtHoraire(page);
    await accueil(page);
    await bouton(bloc(page, 'construire-une-note'), 'Choisir ma pratique').click();
    await PRATIQUES.cumulative(page);
    await grilleEtProduction(page, 'cumulative');
    await cartouche(page);
    // Un appareil lent : ce que l'ouverture remet à 150 ms attend que l'essai le laisse partir.
    await page.addInitScript(() => {
        const poser = window.setTimeout;
        window.__retenus = null;
        window.setTimeout = (f, d, ...x) => (window.__retenus && d === 150 ? (window.__retenus.push(f), 0) : poser(f, d, ...x));
        window.__laisserPartir = () => { const l = window.__retenus; window.__retenus = null; l.forEach((f) => poser(f, 0)); };
    });
    const essayes = [];
    await recevoirEtEvaluer(page, { Tremblay: ['M', 'E'], 'Gagnon-Roy': ['E', 'E'], Nguyen: ['I', 'D'] }, async (menu, niveau, nom) => {
        const accepte = await menu.selectOption(niveau, { timeout: 1500 }).then(() => true, () => false);
        await page.evaluate(() => window.__laisserPartir());
        await palettePosee(page);
        if (accepte) await expect(menu, `${nom} : le niveau accepté reste`).toHaveValue(niveau, { timeout: 1000 });
        essayes.push(nom);
    });
    expect(essayes).toHaveLength(3);
    await FINS.cumulative(page);
    expect(erreurs).toEqual([]);
});
