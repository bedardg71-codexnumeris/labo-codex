import { test, expect } from '@playwright/test';
import { repondreAuxQuestions } from './harness/questions-de-la-pratique.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// « CONSTRUIRE UNE NOTE » : « COLLER MON RÉSUMÉ » ET LES JETONS — 31 DÉCEMBRE 2026 (js/pratique-resume.js, js/vue-simple.js)
// =======================================================================
// Rien en base avant « Créer ma pratique » ; ce que l'écran montre est ce qui s'écrit. Noms fictifs. Captures : CAPTURES_DEMARCHES=<dossier>.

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
const bouton = (page, nom) => ecran(page).getByRole('button', { name: nom, exact: true });
const donnees = (page, k) => page.evaluate((n) => db.getSync(cle(n), null), k);
const pratiques = async (page) => (await donnees(page, 'pratiquesConfigurables')) || [];
const debordement = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const resume = (famille, echelle = '0-1-2-3-4 | RÉUSSITE : 2 (50 %) | MAÎTRISE : 3 (75 %)', regler = 'deux jetons de délai <b>de 48 heures</b>') => `COURS : Cours fictif (000-000)
ÉCHELLE : ${echelle}
CIBLE 1 : Analyser un texte <img src=x onerror=alert(1)>
  CRITÈRE : 1.1 Relève les procédés | TYPE : holistique | SOMMATIF
  CRITÈRE : 1.2 Explique leur effet | TYPE : holistique | SOMMATIF
CIBLE 2 : Construire une argumentation
FAMILLE CHOISIE : ${famille} | RAISON : raison fictive
À RÉGLER DANS L'ASSISTANT DE LUCIOLE : ${regler}
À DÉCIDER : le poids de la production finale`;
const coller = async (page, texte) => { await bouton(page, 'Remplir ma pratique avec un résumé').click(); await page.locator('#vs-resume-texte').fill(texte); await bouton(page, 'Lire mon résumé').click(); };
/** Répondre aux questions communes (31 déc. 2026), puis créer. */
const creer = async (page) => { await repondreAuxQuestions(page); await bouton(page, 'Créer ma pratique').click(); };
const reglerLesJetons = (page) => page.locator('#vs-bloc-reprise [data-action="VueSimple.regler"]').click();

test('Par standards : rien avant de créer ; les corrections suivent ; un délai seulement, avec le rappel du résumé', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await capture(page, 'n-familles');
    await coller(page, 'Bonjour');
    await expect(ecran(page).locator('.vs-erreur')).toContainText('ne reconnaît pas ce texte');
    await page.locator('#vs-resume-texte').fill(resume('Alternative, Par standards'));
    await bouton(page, 'Lire mon résumé').click();
    await expect(ecran(page).locator('h2')).toHaveText('Voici ce que Luciole a compris');
    await expect(ecran(page).getByRole('radio', { name: 'Par standards' })).toBeChecked();
    await expect(ecran(page)).toContainText('Luciole l’emploiera');
    await capture(page, 'n-lu-standards');
    expect(await pratiques(page)).toEqual([]);
    await page.locator('#vs-resume-cible-1').fill('Argumenter');
    await page.locator('#vs-resume-criteres-1').fill('Formule une thèse\n\nAppuie sur des preuves');
    // Un détour par une autre étape ne perd ni le texte ni les corrections.
    await page.evaluate(() => { window.VueSimple.aller('classe'); window.VueSimple.aller('pratique'); });
    await bouton(page, 'Remplir ma pratique avec un résumé').click();
    await expect(page.locator('#vs-resume-cible-1')).toHaveValue('Argumenter');
    await creer(page);
    await expect(ecran(page).locator('.vs-succes')).toHaveText('Ta pratique est créée.');
    const [p] = await pratiques(page);
    const [ensemble] = await donnees(page, 'ensemblesCibles');
    expect(p.configuration).toMatchObject({ type: 'cibles', ensembleCiblesId: ensemble.id, niveauSansDonnee: '0' });
    expect(ensemble.cibles.map((c) => [c.etiquette, c.criteres.map((k) => k.texte)])).toEqual([['Analyser un texte <img src=x onerror=alert(1)>', ['Relève les procédés', 'Explique leur effet']], ['Argumenter', ['Formule une thèse', 'Appuie sur des preuves']]]);
    await reglerLesJetons(page);
    await expect(ecran(page).locator('.vs-rappel')).toContainText('Deux jetons de délai <b>de 48 heures</b>');
    await expect(page.locator('#vs-reprise-offerte')).toHaveCount(0);
    await expect(ecran(page)).toContainText('Prévois ces occasions dans ton trimestre.');
    await page.locator('#vs-jetons-delai').fill('2,5');
    await bouton(page, 'Enregistrer').click();
    await expect(ecran(page).locator('.vs-erreur')).toContainText('de 0 à 20');
    await page.locator('#vs-jetons-delai').fill('2');
    await page.locator('#vs-jetons-duree').fill('2');
    await capture(page, 'n-jetons-standards');
    await bouton(page, 'Enregistrer').click();
    await expect(page.locator('#vs-bloc-reprise')).toContainText('2 jetons de délai par étudiant·e, 2 jours chacun.');
    const jetons = await page.evaluate(() => { const c = window.jetonsDeclares(); return [c.delai.nombre, c.reprise.nombre, c.repriseCiblee.actif]; });
    expect(jetons).toEqual([2, 0, false]);
    expect(erreurs).toEqual([]);
});

test('Par standards avec une échelle à soi ; hybride : « Créer » attend une reprise ou une sélection ; les cibles ne sont pas créées', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await page.evaluate(() => modifierEtAnnoncer(cle('echellesTemplates'), (l) => (l || []).concat([{ id: 'ECH_F', nom: 'Échelle fictive', dansBibliotheque: true, niveaux: ['N', 'A', 'B'].map((code, i) => ({ code, nom: code, min: i * 30, max: i * 30 + 29.99, valeurCalcul: i * 50 })) }]), []));
    await coller(page, resume('Alternative, Par standards', 'N-A-B | RÉUSSITE : A | MAÎTRISE : B'));
    await expect(ecran(page)).toContainText('Tu as déjà une échelle avec ces niveaux : « Échelle fictive ».');
    await creer(page);
    await expect(ecran(page).locator('.vs-succes')).toBeVisible();
    expect((await pratiques(page))[0].configuration).toMatchObject({ echelleId: 'ECH_F', niveauSansDonnee: 'N' });
    await bouton(page, 'Changer de famille').click();
    await coller(page, resume('Hybride', 'X-Y-Z', 'une reprise par étudiant·e'));
    await expect(bouton(page, 'Créer ma pratique')).toBeDisabled();
    await expect(ecran(page)).toContainText('Ton résumé en contient 2.');
    await expect(ecran(page)).toContainText('Aucune de tes échelles n’a ces niveaux');
    await expect(page.locator('#vs-resume-reprise')).not.toBeChecked();
    await ecran(page).getByLabel('Je retiens les meilleurs résultats').check();
    await expect(page.locator('#vs-resume-manque')).toHaveText('Il manque le nombre de productions retenues.');
    await repondreAuxQuestions(page);
    await expect(bouton(page, 'Créer ma pratique')).toBeDisabled();
    await page.locator('#vs-resume-nombre').fill('3');
    await expect(bouton(page, 'Créer ma pratique')).toBeEnabled();
    await capture(page, 'n-lu-hybride');
    await page.locator('#vs-resume-reprise').check();
    await creer(page);
    await expect(ecran(page).locator('.vs-succes')).toBeVisible();
    const p = (await pratiques(page)).at(-1);
    expect([p.nom, p.configuration.portfolio.methodeSelection, p.configuration.portfolio.nombreARetenir, p.jetons.nombreReprise]).toEqual(['Hybride', 'meilleurs', 3, null]);
    expect((await donnees(page, 'ensemblesCibles')).length).toBe(1);
    expect(erreurs).toEqual([]);
});

test('au téléphone : cumulative ; la reprise dit que la pratique deviendra hybride ; aucun débordement', async ({ page }) => {
    const erreurs = await ouvrir(page, 390);
    await coller(page, resume('Cumulative', 'I-D-M-E | RÉUSSITE : D (60 %) | MAÎTRISE : M (75 %)'));
    expect(await debordement(page)).toBeLessThanOrEqual(0);
    await capture(page, 'n-lu-cumulative-390');
    await creer(page);
    await expect(page.locator('#vs-bloc-reprise .vs-valeur')).toHaveText('Aucun jeton.');
    await reglerLesJetons(page);
    await page.locator('#vs-jetons-delai').fill('1');
    await expect(ecran(page).locator('.vs-deviendra')).toHaveCount(0);
    await page.locator('#vs-reprise-offerte').check();
    await page.locator('input[name="vs-reprise-compte"][value="meilleur"]').check();   // ↻ 31 déc. 2026 : rien n'est choisi d'avance
    await page.locator('#vs-jetons-duree').fill('2');
    await expect(ecran(page).locator('.vs-deviendra')).toContainText('Ta pratique deviendra hybride.');
    await expect(page.locator('#vs-jetons-delai')).toHaveValue('1');
    await page.locator('#vs-jetons-reprise').fill('2');
    expect(await debordement(page)).toBeLessThanOrEqual(0);
    await capture(page, 'n-jetons-390');
    await bouton(page, 'Enregistrer').click();
    await expect(ecran(page).locator('.vs-succes')).toHaveText('Jetons enregistrés. Ta pratique est maintenant hybride.');
    await expect(page.locator('#vs-bloc-reprise')).toContainText('2 jetons de reprise par étudiant·e.');
    expect(erreurs).toEqual([]);
});
