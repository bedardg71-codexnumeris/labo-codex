import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { fichiersEnBaseSousWebkit } from './harness/fichiers-en-base-webkit.js';

// =======================================================================
// « RECEVOIR LES PRODUCTIONS », À L'ACCUEIL — 30 DÉCEMBRE 2026 (js/demarche-recevoir.js)
// =======================================================================
// Déposer, vérifier et classer, évaluer : la file, l'importation et l'évaluation sont celles de l'application.
// Noms et images fictifs. Captures : CAPTURES_DEMARCHES=<dossier>.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = process.env.CAPTURES_DEMARCHES || '';
const capture = async (page, nom) => { if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, nom + '.png'), fullPage: true }); };

async function ouvrir(page, { largeur = 1180, clair = false, production = true } = {}) {
    // Le rappel de sauvegarde peut se poser par-dessus un geste après l'importation : reporté, comme le ferait la personne.
    const rappel = page.locator('#overlay-backup-reminder.actif');
    await page.addLocatorHandler(rappel, () => rappel.getByRole('button', { name: 'Plus tard' }).click());
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await fichiersEnBaseSousWebkit(page);   // le WebKit de Playwright refuse un fichier en base, sur le Mac aussi
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c); window.AccueilDemarches.basculer('recevoir-les-productions'); window.VueSimple.aller('classe'); }, clair);
    await page.locator('#vs-liste').fill('9990001, Albatros, Ada\n9990002, Baobab, Boréal\n9990003, Cèdre, Cléo');
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    await page.evaluate(async (avec) => {
        const coursId = db.getSync(cle('groupesCours'), [])[0].coursId;
        if (avec) await modifierEtAnnoncer(cle('productions'), (l) => (l || []).concat([
            { id: 'PROD_1', titre: 'Mesure <b>1</b>', type: 'travail', ponderation: 10, coursId }, { id: 'PROD_2', titre: 'Exposé', type: 'travail', ponderation: 10, coursId }]), []);
        window.afficherSection('accueil');
    }, production);
    return erreurs;
}
const bloc = (page) => page.locator('[data-demarche="recevoir-les-productions"]');
const ecran = (page) => page.locator('#demarche-recevoir-contenu');
const bouton = (ou, nom) => ou.getByRole('button', { name: nom, exact: true });
const coches = (page) => ecran(page).locator('.bc-etape').evaluateAll((n) => n.map((b) => b.classList.contains('bc-complet')));
const ranges = (page) => page.evaluate(() => (db.getSync(cle('fichiersTravaux'), []) || []).map((f) => [String(f.etudiantDA), f.productionId]).sort());

/** Dépose des images, comme un glisser-déposer. */
async function deposer(page, noms) {
    const dt = await page.evaluateHandle(async (liste) => {
        const d = new DataTransfer();
        for (const [i, nom] of liste.entries()) {
            const c = document.createElement('canvas'); c.width = 300; c.height = 400;
            const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 300, 400); x.fillStyle = '#000'; x.fillText('page ' + i, 40, 60 + i * 20);
            const b = await new Promise((ok) => c.toBlob(ok, 'image/png'));
            d.items.add(new File([b], nom, { type: 'image/png', lastModified: Date.UTC(2026, 10, 3) + i }));
        }
        return d;
    }, noms);
    await page.dispatchEvent('#dr-zone', 'drop', { dataTransfer: dt });
}
async function commencer(page, production = 'PROD_1') {
    await bouton(bloc(page), 'Commencer').click();
    await page.locator('#dr-production').selectOption(production);
}
async function importer(page, mot) {
    await bouton(ecran(page), mot).click();
    const fenetre = page.locator('#pipeline-modal-overlay');
    await expect(fenetre).toContainText('Mesure <b>1</b>');
    await fenetre.getByRole('button', { name: 'Oui, importer' }).click();
    await expect(ecran(page).locator('.vs-titre')).toHaveText('Classées', { timeout: 15000 });
}
const evaluee = (page, da, productionId) => page.evaluate(async ([d, p]) => {
    const g = db.getSync('groupeCoursActif', null);
    await modifierEtAnnoncer(cle('evaluationsSauvegardees'), (l) => (l || []).concat([{ id: 'EVAL_' + d, etudiantDA: d, productionId: p, groupeCoursId: g.id, coursId: g.coursId, verrouillee: true, statutRemise: 'remis', noteFinale: 80, niveauFinal: 'M', criteres: [] }]), []);
}, [da, productionId]);

test('déposer, corriger un nom, importer, reclasser, évaluer : la chaîne suit, rien n’est importé avant', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await capture(page, 'r-accueil');
    await commencer(page);
    await expect(ecran(page)).toContainText('Rien à importer');
    expect(await coches(page)).toEqual([false, false, false, false]);
    await capture(page, 'r-deposer');
    await deposer(page, ['Albatros_Ada_9990001_p1.png', 'Albatros_Ada_9990001_p2.png', 'IMG_0412.png']);
    await expect(ecran(page).locator('.vs-titre')).toHaveText('À qui est chaque production ?');
    await expect(ecran(page).locator('.dr-copie')).toHaveCount(2);
    await expect(ecran(page)).toContainText('1 production sans étudiant·e');
    await expect(ecran(page).locator('img.dr-vignette')).toHaveCount(2);
    expect(await coches(page)).toEqual([true, false, false, false]);
    expect(await ranges(page)).toEqual([]);
    await capture(page, 'r-verifier');
    await page.locator('#dr-copie2').selectOption('9990002');
    await expect(ecran(page)).not.toContainText('sans étudiant·e');
    await importer(page, 'Importer 2 productions');
    expect(await ranges(page)).toEqual([['9990001', 'PROD_1'], ['9990002', 'PROD_1']]);
    await expect(ecran(page)).toContainText('2 productions reçues sur 3');
    await expect(ecran(page).locator('.dr-absents')).toHaveText('Cléo Cèdre');
    expect(await coches(page)).toEqual([true, true, false, false]);
    await expect(ecran(page).locator('.dr-vignette img')).toHaveCount(2);
    await capture(page, 'r-classer');
    await ecran(page).locator('.dr-copie select').nth(1).selectOption('9990003');
    await expect.poll(() => ranges(page)).toEqual([['9990001', 'PROD_1'], ['9990003', 'PROD_1']]);
    await expect(ecran(page).locator('.dr-absents')).toHaveText('Boréal Baobab');

    await bouton(ecran(page), 'Étape suivante : évaluer').click();
    await expect(ecran(page).locator('.dr-ligne')).toHaveCount(3);
    await expect(ecran(page).locator('.dr-ligne').last()).toContainText('Pas encore reçue');
    await expect(ecran(page)).toContainText('pas encore de grille');
    await capture(page, 'r-evaluer');
    await bouton(ecran(page), 'Évaluer : Ada Albatros').click();
    await expect(page.locator('#evaluations-annoter')).toBeVisible();
    await expect(page.locator('#travaux-palette-eval-droite')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#evaluations-annoter > .dg-tete .bc-etape')).toHaveCount(4);   // ↻ 1.320 : l'étape « Rendre tes rétroactions »
    await capture(page, 'r-annoter');
    await evaluee(page, '9990001', 'PROD_1');
    await page.locator('.dg-tete .bc-etape').nth(2).click();
    await expect(ecran(page)).toContainText('Performance (P)');
    expect(await coches(page)).toEqual([true, true, false, false]);
    await expect(bouton(ecran(page), 'Étape suivante : rendre tes rétroactions')).toBeVisible();   // dès une évaluation verrouillée
    await evaluee(page, '9990003', 'PROD_1');
    await expect.poll(() => coches(page)).toEqual([true, true, true, false]);
    await page.evaluate(() => window.DemarcheRecevoir.aller('evaluer'));
    await expect(ecran(page)).toContainText('tout ce que tu as reçu est évalué');
    await capture(page, 'r-fini');
    await bouton(ecran(page), 'Voir ton groupe').click();
    await expect(page.locator('#suivi-groupe')).toBeVisible();
    await page.evaluate(() => window.afficherSection('accueil'));
    // ↻ 1.320 (tri des parcours) : tout évalué ne ferme plus la démarche, il reste à rendre les rétroactions.
    await expect(bloc(page)).not.toContainText('tout est évalué');
    await expect(bloc(page).locator('.aud-etape')).toHaveCount(4);
    await expect(bloc(page).locator('.aud-etape').nth(3)).toContainText('Rendre tes rétroactions');
    await expect(bloc(page).locator('.aud-etape').nth(3)).toContainText('2 rétroactions prêtes à rendre');
    await page.evaluate(() => window.DemarcheRecevoir.aller('rendre'));
    await expect(ecran(page)).toContainText('Seules les évaluations verrouillées partent.');
    await capture(page, 'r-rendre');
    await bouton(ecran(page), 'Exporter les rétroactions').click();
    await expect(page.locator('#evaluations-exporter')).toBeVisible();
    await expect(page.locator('#travaux-archivage-lea-production')).toHaveValue('PROD_1');   // la production de la démarche, déjà choisie
    await expect(page.locator('#evaluations-exporter > .dg-tete .bc-etape')).toHaveCount(4);
    // Un export d'une AUTRE production ne rend pas celle-ci ; le sien, téléchargé, fait l'étape (le signal de l'export).
    await page.evaluate(() => { document.getElementById('travaux-archivage-lea-production').value = 'PROD_2'; window.dispatchEvent(new CustomEvent('travaux-export-lea-telecharge', { detail: { fichiers: 1 } })); });
    expect(await page.evaluate(() => db.getSync(cle('receptionEnChantier'), null).rendues)).toBeUndefined();
    await page.evaluate(() => { document.getElementById('travaux-archivage-lea-production').value = 'PROD_1'; window.dispatchEvent(new CustomEvent('travaux-export-lea-telecharge', { detail: { fichiers: 0 } })); });
    expect(await page.evaluate(() => db.getSync(cle('receptionEnChantier'), null).rendues), 'un export vide ne rend rien').toBeUndefined();
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('travaux-export-lea-telecharge', { detail: { fichiers: 2 } })));
    await expect.poll(() => page.evaluate(() => db.getSync(cle('receptionEnChantier'), null).rendues)).toBe(true);
    await page.locator('.dg-tete .bc-etape').nth(3).click();
    await expect(ecran(page)).toContainText('Mesure <b>1</b> : tes rétroactions sont exportées.');
    await expect(ecran(page)).toContainText('Dernier geste, hors de l’application : remettre les PDF.');
    expect(await coches(page)).toEqual([true, true, true, true]);
    await capture(page, 'r-rendues');
    await page.evaluate(() => window.afficherSection('accueil'));
    await expect(bloc(page)).toContainText('Mesure <b>1</b> : tout est évalué');
    await bouton(bloc(page), 'Recevoir une autre production').click();
    await expect(bloc(page).locator('.aud-etape')).toHaveCount(4);
    expect(await page.evaluate(() => db.getSync(cle('receptionEnChantier'), null).rendues), 'une autre production : rien de rendu').toBeUndefined();
    expect((await ranges(page)).length).toBe(2);
    expect(erreurs).toEqual([]);
});

test('l’écran détaillé montre la même file et ramène à l’étape ; retirer ; recharger en plein lot', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await commencer(page);
    await deposer(page, ['Albatros_Ada_9990001_x.png', 'Baobab_Boreal_9990002_x.png', 'Inconnu_9998888_x.png']);
    await expect(ecran(page).locator('.dr-copie')).toHaveCount(3);
    await expect(ecran(page)).toContainText('DA 9998888, absent de ce groupe');
    await bouton(ecran(page), 'Voir l’écran détaillé').click();
    await expect(page.locator('#pipeline-select-production')).toHaveValue('PROD_1');
    await expect(page.locator('#evaluations-importer > .dg-tete .bc-etape')).toHaveCount(4);
    await capture(page, 'r-detail');
    await page.locator('.dg-tete .bc-etape').nth(1).click();
    await ecran(page).getByRole('button', { name: /^Retirer .*9998888/ }).click();
    await expect(ecran(page).locator('.dr-copie')).toHaveCount(2);
    await page.reload();
    await attendreApplication(page);
    await page.evaluate(() => window.DemarcheRecevoir.aller('classer'));
    await expect(ecran(page)).toContainText('ces fichiers ne sont plus là');
    await bouton(ecran(page), 'Retirer ces fichiers').click();
    await expect(ecran(page)).toContainText('Aucun fichier déposé');
    expect(await ranges(page)).toEqual([]);
    expect(erreurs).toEqual([]);
});

test('sans étudiant·es, elle mène à « Mettre ta classe en place », même quand un cours existe déjà', async ({ page }) => {
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    for (const avecCours of [false, true]) {
        if (avecCours) await page.evaluate(() => window.VueSimple.creerLeCours('Biologie'));
        await page.evaluate(() => window.DemarcheRecevoir.aller('deposer'));
        await expect(ecran(page)).toContainText('Commence par ta liste.');
        await bouton(ecran(page), 'Coller ma liste').click();
        await expect(page.locator('#section-demarche-classe #vs-liste')).toBeVisible();
    }
});

test('quitter Annoter pendant qu’une production évaluée s’ouvre : l’écran choisi reste, et revenir charge son évaluation', async ({ page }) => {
    await ouvrir(page);
    await commencer(page);
    await deposer(page, ['Albatros_Ada_9990001_p1.png']);
    await expect(ecran(page).locator('.dr-copie')).toHaveCount(1);
    await importer(page, 'Importer 1 production');
    await evaluee(page, '9990001', 'PROD_1');
    // L'ouverture finit par des attentes de 100 à 300 ms : on part juste avant la dernière.
    await page.evaluate(() => {
        const vraie = window.setTimeout;
        window.setTimeout = function (f, ms, ...r) {
            if (ms !== 300 || !/chargerEvaluationExistanteSiPresente/.test(String(f))) return vraie(f, ms, ...r);
            window.setTimeout = vraie;
            naviguerVers('suivi', 'groupe');
            return vraie(() => { f(); window.__ouvertureFinie = true; }, ms);
        };
        window.evaluerProduction('9990001', 'PROD_1');
    });
    await page.waitForFunction(() => window.__ouvertureFinie === true);
    await expect(page.locator('#suivi-groupe')).toBeVisible();
    expect(await page.evaluate(() => sousSectionActive)).toBe('suivi-groupe');
    await page.evaluate(() => { naviguerVers('evaluations', 'annoter'); });   // revenir par l'onglet, sans rouvrir la production
    await expect.poll(() => page.evaluate(() => window.evaluationEnCours && window.evaluationEnCours.idModification)).toBe('EVAL_9990001');
});

test('la file change pendant un appui : le clic compte', async ({ page }) => {
    await ouvrir(page);
    await commencer(page);
    await deposer(page, ['Albatros_Ada_9990001_x.png', 'IMG_0412.png']);
    await expect(ecran(page).locator('img.dr-vignette')).toHaveCount(2);
    const retirer = ecran(page).getByRole('button', { name: /^Retirer .*IMG_0412/ });
    await retirer.hover();
    await page.mouse.down();
    await retirer.evaluate((n) => { window.__avant = n; window.dispatchEvent(new CustomEvent('travaux-file-changee')); });
    // Plus long que l'attente de la démarche (250 ms) : sans correctif, le bouton est déjà remplacé.
    expect(await page.evaluate(() => new Promise((ok) => setTimeout(() => ok(window.__avant.isConnected), 400)))).toBe(true);
    await page.mouse.up();
    await expect(ecran(page).locator('.dr-copie')).toHaveCount(1);
});

test('rien à importer : toute la liste est à évaluer ; sans production, la démarche renvoie à sa voisine', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await commencer(page, 'PROD_2');
    await bouton(ecran(page), 'Rien à importer').click();
    await expect(ecran(page).locator('.dr-ligne')).toHaveCount(3);
    expect(await coches(page)).toEqual([true, true, false, false]);
    await capture(page, 'r-sans-fichier');
    await bouton(ecran(page), 'Évaluer : Boréal Baobab').click();
    await expect(page.locator('#evaluations-annoter')).toBeVisible();
    await expect.poll(() => page.evaluate(() => (document.getElementById('selectEtudiantEval') || document.querySelector('[id^="selectEtudiant"]') || {}).value)).toBe('9990002');
    await page.evaluate(() => window.DemarcheRecevoir.aller('deposer'));
    await bouton(ecran(page), 'J’ai des fichiers à importer').click();
    await expect(page.locator('#dr-zone')).toBeVisible();
    await page.evaluate(async () => { await modifierEtAnnoncer(cle('productions'), () => [], []); window.DemarcheRecevoir.aller('deposer'); });
    await bouton(ecran(page), 'Préparer une production').click();
    await expect(page.locator('#demarche-production-contenu')).toBeVisible();
    expect(erreurs).toEqual([]);
});

for (const [largeur, clair] of [[1180, false], [820, true], [390, true]]) {
    test(`rien ne déborde à ${largeur} px, chaque bouton a 44 px`, async ({ page }) => {
        await ouvrir(page, { largeur, clair });
        const juger = async (nom) => {
            expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
            const petits = await page.evaluate((s) => [...document.querySelectorAll(s)].filter((b) => b.checkVisibility() && b.offsetHeight < 44).map((b) => b.textContent || b.id), '#demarche-recevoir-contenu button, #demarche-recevoir-contenu select, [data-demarche="recevoir-les-productions"] button');   // d'un seul tenant : un redessin entre la liste et la mesure rendait des nœuds détachés
            expect(petits).toEqual([]);
            // « Retirer » ne passe jamais par-dessus le menu des noms.
            expect(await page.locator('.dr-copie').evaluateAll((n) => n.filter((l) => { const b = l.querySelector(':scope > .btn'); return b && l.querySelector('select').getBoundingClientRect().right > b.getBoundingClientRect().left; }).length)).toBe(0);
            await capture(page, `${nom}-${largeur}`);
        };
        await juger('r-accueil');
        await commencer(page); await juger('r-deposer');
        await deposer(page, ['Albatros_Ada_9990001_un-nom-de-fichier-vraiment-tres-long-sans-espace.png', 'IMG_0412.png']);
        await expect(ecran(page).locator('.dr-copie')).toHaveCount(2); await juger('r-verifier');
        await page.locator('#dr-copie1').selectOption('9990002');
        await importer(page, 'Importer 2 productions'); await juger('r-classer');
        await bouton(ecran(page), 'Étape suivante : évaluer').click(); await juger('r-evaluer');
    });
}
