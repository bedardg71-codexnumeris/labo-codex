import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { versLEtape } from './harness/etapes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #1347 — « DÉNOTATION » CHOISIE SANS CIBLE : L'ÉCRAN DIT AUSSITÔT QU'IL EN FAUT UNE (décision de Grégoire, 9 déc. 2026,
// 18 h 46 : « l'écran dit aussitôt que la dénotation attend au moins une cible ; le type s'enregistre avec la première
// cible, comme aujourd'hui »).
// MESURÉ le 9 déc. sur le sommet de la 1.270 (Chromium) : l'écran le disait DÉJÀ. Le choix au menu « Calcul de la note »
// passe par `questionsAvantDEcrireMat` (js/pratiques-gestion.js), qui refuse d'écrire et affiche l'avis « Aucune cible »
// avec les mots validés par Grégoire le 23 sept. 2026 (`MOTIF_AUCUNE_CIBLE`, js/pratiques/editeur-cibles.js). La fiche
// #1347 (« rien à l'écran ne le dit ») avait été écrite depuis un banc qui ne regardait pas l'avis. Aucun code ni aucun
// mot n'est donc changé : ce banc FIXE le comportement, qu'aucun essai ne tenait.
// Un espace neuf, né en vue simple (deux étudiant·es fictif·ves), comme fiche-composee-2026-12-02.spec.js.
// BREAK-TEST (9 déc. 2026, Chromium) : `notifications.erreur('Aucune cible', motif)` retiré de `questionsAvantDEcrireMat`
// → ROUGE (« l'avis paraît aussitôt ») ; le `return false` qui le suit retiré → ROUGE (« rien n'est enregistré »).
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i, /net::ERR_FAILED/i,
    /Origin null is not allowed by Access-Control-Allow-Origin/i];
const LISTE = '9990001, Albatros, Ada\n9990002;Baobab;Boréal';

async function espaceNeuf(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    page.on('dialog', async (d) => { await d.accept(); });
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    await versLEtape(page, 'classe');
    await page.fill('#vs-liste', LISTE);
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    return erreurs;
}

/** Le chemin d'une personne : vue étendue › Conception › Pratiques › « + Nouvelle pratique » › « Modèle cumulatif ». */
async function modeleCumulatif(page) {
    // ↻ 30 déc. 2026 : une personne nouvelle arrive par l'onglet dans la vue concise ; ce banc juge la vue détaillée, choisie d'avance.
    await page.evaluate(() => window.VuesEcrans.choisir('conception-pratiques-notation', 'detaillee'));
    await page.locator('button[data-onglet="conception"]').click();
    await page.getByRole('button', { name: 'Pratiques', exact: true }).first().click();
    await page.locator('[data-action="creerNouvellePratique"]').click();
    await page.getByText("Partir d'un modèle", { exact: true }).click();
    await page.getByRole('button', { name: /Suivant/ }).click();
    await page.locator('label', { hasText: 'Modèle cumulatif' }).click();
    await page.getByRole('button', { name: /Suivant/ }).click();
    // 3 déc. 2026 (décision de Grégoire) : l'écran « Ta pratique de notation a été identifiée comme… » ne dit plus « Variante : Classique ».
    await expect(page.locator('.wizard-v2-recap-diagnostic')).toContainText('Cumulative');
    await expect(page.locator('.wizard-v2-recap-diagnostic')).not.toContainText('Variante');
    await page.locator('[data-action="creerPratiqueV2"]').click();
    await expect(page.locator('#menuPratiques option', { hasText: 'Modèle cumulatif' })).toHaveCount(1);
    await page.locator('#menuPratiques').selectOption({ label: 'Modèle cumulatif' });
    await expect(page.locator('#mat-titre-pratique')).toHaveText('Modèle cumulatif');
}
test('#1347 : « Dénotation » sans cible, l\'écran dit aussitôt qu\'il en faut une ; le type s\'enregistre avec la première cible', async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 1180, height: 820 });
    const erreurs = await espaceNeuf(page);
    await modeleCumulatif(page);
    const enregistre = () => page.evaluate(() => { const p = db.getSync(cle('pratiquesConfigurables'), [])[0]; return { type: p.type, objectifs: ((p.configuration || {}).objectifs || []).length }; });
    expect((await enregistre()).type).toBe('sommative');

    await page.locator('#mat-pratique-type').selectOption('denotation');
    // L'avis paraît aussitôt, avec les mots validés le 23 sept. 2026 ; la liste des cibles est à l'écran, prête à en recevoir une.
    // #1081 (4.31, 23 déc. 2026) : le refus est dit par le TÉMOIN (« Non enregistré – Modifier la pratique : … »), plus par
    // une notification. Les mots du motif sont ceux du 23 sept. ; le témoin les amorce en minuscule, comme ses autres raisons.
    const avis = page.locator('#temoin-enregistrement .temoin-enregistrement-echec-texte');
    await expect(avis, 'l\'avis paraît aussitôt').toBeVisible();
    await expect(avis).toHaveText('Non enregistré – Modifier la pratique : la dénotation attend au moins une cible. Sans cible, aucune note ne peut dépasser 59.');
    await expect(page.locator('.notification-erreur')).toHaveCount(0);
    await expect(page.locator('#mat-config-denotation')).toBeVisible();
    await expect(page.locator('#mat-den-cibles .editeur-cibles-nom')).toHaveCount(1);
    // Rien n'est enregistré tant qu'aucune cible n'est écrite.
    expect(await enregistre(), 'rien n\'est enregistré').toEqual({ type: 'sommative', objectifs: 0 });

    // La première cible enregistre le type.
    await page.locator('#mat-den-cibles .editeur-cibles-nom').first().fill('Cible fictive');
    await page.locator('#mat-den-cibles .editeur-cibles-nom').first().blur();
    await expect.poll(enregistre).toEqual({ type: 'denotation', objectifs: 1 });
    // La première cible enregistrée retire le « Non enregistré » (même clé).
    await expect(avis).toBeHidden();
    expect(erreurs, 'aucune erreur de console').toEqual([]);
});
