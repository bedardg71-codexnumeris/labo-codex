import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// « CONSTRUIRE UNE ÉCHELLE », À L'ACCUEIL — 31 DÉCEMBRE 2026 (js/demarche-echelle.js)
// =======================================================================
// Les trois départs, des niveaux à l'emploi ; rien en base avant que l'échelle soit complète ; ce qui a servi n'est pas touché.
// Le groupe est sans pratique, puis « Par standards ». Noms fictifs. Captures : CAPTURES_DEMARCHES=<dossier>.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = process.env.CAPTURES_DEMARCHES || '';
const capture = async (page, nom) => { if (DOSSIER) await page.screenshot({ path: path.join(DOSSIER, nom + '.png'), fullPage: true }); };

async function ouvrir(page, { largeur = 1180, standards = false } = {}) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('file://' + path.join(racine, 'index.html'));
    await attendreApplication(page);
    await page.evaluate(() => db.setSync('backupNePlusRappeler', 'true'));   // une évaluation fait paraître le rappel du codex, par-dessus l'écran
    await page.evaluate(() => { window.AccueilDemarches.basculer('construire-une-echelle'); window.VueSimple.aller('classe'); });
    await page.locator('#vs-liste').fill('9990001, Albatros, Ada\n9990002, Baobab, Boréal');
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    await page.evaluate(async (std) => {
        const groupe = (db.getSync(cle('groupesCours'), []) || [])[0];
        const coursId = groupe.coursId;
        const niveaux = [['N', 'Non atteint', 0, 59.99, 0], ['A', 'Atteint', 60, 100, 100]].map(([code, nom, min, max, valeurCalcul]) => ({ code, nom, min, max, valeurCalcul }));
        const p = (id, titre, reste) => Object.assign({ id, titre, type: 'examen', coursId, ponderation: 10, dansBibliotheque: true, grilleId: '', echelleId: '' }, reste);
        await modifierEtAnnoncer(cle('echellesTemplates'), (l) => (l || []).concat([{ id: 'ECH_D', nom: 'Échelle <i>du département</i>', niveaux, dansBibliotheque: true }]), []);
        await modifierEtAnnoncer(cle('productions'), () => [p('P1', 'Analyse 1'), p('P2', 'Exposé oral', { echelleId: 'ECH_D' }), p('P3', 'Examen', { echelleId: 'ECH_D' })], []);
        await modifierEtAnnoncer(cle('evaluationsSauvegardees'), () => [{ id: 'EV1', etudiantDA: '9990001', productionId: 'P3', echelleId: 'ECH_D', niveauFinal: 'A', noteFinale: 100 }], []);
        if (std) {
            await window.EnsemblesCibles.enregistrer({ id: 'ENSC', coursId, cibles: [{ id: 'C1', etiquette: 'Cible 1', enonce: '', criteres: [], poids: 1 }] }, {});
            await modifierEtAnnoncer(cle('pratiquesConfigurables'), (l) => (l || []).concat([{ id: 'PRAT', nom: 'Par standards', type: 'cibles', pratiques: ['CIB'], dansBibliotheque: true, calcul_note: { methode: 'niveaux_par_cible' },
                configuration: { type: 'cibles', ensembleCiblesId: 'ENSC', echelleId: 'ECH_D', niveauSansDonnee: 'N' } }]), []);
            await window.PratiqueManager.changerPratiqueActive('PRAT');
        }
        window.afficherSection('accueil');
    }, standards);
    return erreurs;
}
const bloc = (page) => page.locator('[data-demarche="construire-une-echelle"]');
const ecran = (page) => page.locator('#demarche-echelle-contenu');
const bouton = (ou, nom) => ou.getByRole('button', { name: nom, exact: true });
const donnees = (page, k) => page.evaluate((n) => db.getSync(cle(n), null), k);
const lEchelle = async (page) => { const r = await donnees(page, 'echelleEnChantier'); return (await donnees(page, 'echellesTemplates')).find((e) => e.id === r.echelleId); };
const nbEchelles = async (page) => (await donnees(page, 'echellesTemplates')).length;
const coches = (page) => ecran(page).locator('.bc-etape').evaluateAll((n) => n.map((b) => b.classList.contains('bc-complet')));
const commencer = async (page, depart) => { await bouton(bloc(page), 'Commencer').click(); await bouton(ecran(page), depart).click(); };
const debordement = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('mes niveaux : rien en base avant la fin ; les plages suivent ; la question avant d’abandonner ; association', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await capture(page, 'e-accueil');
    await bouton(bloc(page), 'Commencer').click();
    await expect(ecran(page).locator('.dg-depart')).toHaveCount(3);
    await capture(page, 'e-departs');
    await bouton(ecran(page), 'Écrire mes niveaux').click();
    await page.locator('#de-colle').fill('0 : Rien\nN : Non <b>atteint</b>\nPartiel\nA : Atteint');
    await bouton(ecran(page), 'Ranger mes niveaux').click();
    await expect(ecran(page)).toContainText('Il manque un code à certains niveaux.');
    expect(await coches(page)).toEqual([false, false, false]);
    await page.locator('#de-code-2').fill('n');
    await page.locator('#de-code-2').press('Tab');
    await expect(ecran(page).locator('.vs-erreur')).toContainText('même code');
    await page.locator('#de-code-2').fill('P');
    await page.locator('#de-nom').fill('Échelle <i>du département</i>');
    await page.locator('#de-nom').press('Tab');
    await expect(page.locator('#de-nom-retour')).toContainText('porte déjà ce nom');
    await page.locator('#de-nom').fill('Ma quatre');
    await page.locator('#de-description-3').fill('Tu respectes la consigne.');
    await capture(page, 'e-niveaux');
    await bouton(ecran(page), 'Étape suivante : tes pourcentages et tes seuils').click();   // le champ quitté s'écrit d'abord
    await expect.poll(() => coches(page)).toEqual([true, false, false]);
    const avant = await nbEchelles(page);

    await expect(page.locator('#de-min-0')).toHaveCount(0);
    await expect(ecran(page)).toContainText('aucun pourcentage ne donne ce niveau');
    await expect(ecran(page)).toContainText('« Intégrité académique »');
    await expect(page.locator('#de-min-1')).toHaveValue('0');
    await page.locator('#de-min-2').fill('abc');
    await page.locator('#de-min-2').press('Tab');
    await expect(ecran(page)).toContainText('Écris un nombre de 0 à 100.');
    await page.locator('#de-min-2').fill('50');
    await page.locator('#de-min-3').fill('79,5');
    await page.locator('#de-min-3').press('Tab');
    await expect(ecran(page)).toContainText('de 50 à 79,49 %');
    await expect(ecran(page)).toContainText('de 79,5 à 100 %');
    await capture(page, 'e-nombres-en-cours');

    // relire avant d'avoir fini, sans pouvoir employer ; l'abandon demande
    await bouton(ecran(page), 'Étape suivante : relire et employer').click();
    await expect(ecran(page)).toContainText('Non <b>atteint</b>');
    await expect(ecran(page)).toContainText('Avant de t’en servir');
    await expect(ecran(page).locator('input[type="checkbox"]')).toHaveCount(0);
    await capture(page, 'e-relire-incomplete');
    expect(await nbEchelles(page)).toBe(avant);
    await page.evaluate(() => window.afficherSection('accueil'));
    await bouton(bloc(page), 'Construire une autre échelle').click();
    await bouton(page.getByRole('dialog'), 'Continuer cette échelle').click();
    await expect(bloc(page)).toContainText('En chantier : Ma quatre');

    await bouton(bloc(page), 'Fixer les nombres').click();
    for (const [i, v] of [0, 30, 65, 95].entries()) await page.locator(`#de-valeurCalcul-${i}`).fill(String(v));
    await page.locator('#de-valeurCalcul-3').press('Tab');
    await page.locator('#de-seuilSuffisance').selectOption('A');
    await page.locator('#de-seuilMaitrise').selectOption('P');
    await expect(page.locator('#de-reste')).toContainText('un seuil de maîtrise au moins aussi haut');
    await page.locator('#de-seuilSuffisance').selectOption('P');
    await page.locator('#de-seuilMaitrise').selectOption('A');
    await expect(page.locator('#de-reste')).toBeEmpty();
    await expect.poll(() => coches(page)).toEqual([true, true, false]);
    expect(await nbEchelles(page)).toBe(avant + 1);
    // Les écritures se suivent (js/demarche-echelle.js, `enFile`) : l'échelle naît au premier seuil complet, le second choix s'y range ensuite.
    await expect.poll(async () => (await lEchelle(page)).seuilMaitrise).toBe('A');
    const e = await lEchelle(page);
    expect(e).toMatchObject({ nom: 'Ma quatre', seuilSuffisance: 'P', seuilMaitrise: 'A', dansBibliotheque: true });
    expect(e.niveaux.map((n) => [n.code, n.min, n.max, n.valeurCalcul])).toEqual([['0', 0, 0, 0], ['N', 0, 49.99, 30], ['P', 50, 79.49, 65], ['A', 79.5, 100, 95]]);
    expect((await donnees(page, 'echelleEnChantier')).brouillon).toBe(null);

    await bouton(ecran(page), 'Étape suivante : relire et employer').click();
    const caseDe = (nom) => ecran(page).getByRole('checkbox', { name: nom });
    await expect(caseDe(/Examen/)).toBeDisabled();
    await expect(ecran(page)).toContainText('emploie déjà « Échelle <i>du département</i> » dans 1 évaluation');
    await caseDe(/Exposé oral/).check();
    await caseDe(/Exposé oral/).uncheck();
    await expect.poll(async () => (await donnees(page, 'productions'))[1].echelleId).toBe('ECH_D');   // ce qu'elle employait revient
    await caseDe(/Analyse 1/).check();
    await expect(ecran(page)).toContainText('Ma quatre est en service.');
    expect((await donnees(page, 'productions')).map((p) => p.echelleId)).toEqual([e.id, 'ECH_D', 'ECH_D']);
    await capture(page, 'e-employer');
    await bouton(ecran(page), 'Revenir à l’accueil').click();
    await expect(bloc(page)).toContainText('Ma quatre est en service');
    await expect(bloc(page)).toContainText('associée à Analyse 1');
    await capture(page, 'e-en-service');
    await bouton(bloc(page), 'Construire une autre échelle').click();
    await expect(bouton(bloc(page), 'Commencer')).toBeVisible();
    expect(await nbEchelles(page)).toBe(avant + 1);
    expect(erreurs).toEqual([]);
});

test('une copie de l’échelle de Luciole ; la fiche et la démarche se suivent ; une échelle qui a servi se lit seulement', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await commencer(page, 'Voir l’échelle');
    await expect(ecran(page).getByRole('button', { name: /^Partir de cette échelle/ })).toHaveCount(2);   // sans pratique : les deux
    await capture(page, 'e-luciole');
    const avant = await page.evaluate(() => JSON.stringify((db.getSync(cle('echellesTemplates'), []) || []).filter((x) => x.id === 'ECHELLE_IDME_DEPART')));
    await ecran(page).getByRole('button', { name: /IDME/ }).click();
    await expect(ecran(page)).toContainText('Ta copie est prête.');
    await expect(page.locator('#de-code-0')).toHaveValue('0');
    const copie = await lEchelle(page);
    expect(copie.niveaux.map((n) => [n.code, n.min, n.max, n.valeurCalcul])).toEqual([['0', 0, 0, 0], ['I', 0, 59.99, 40], ['D', 60, 74.99, 60], ['M', 75, 84.99, 75], ['E', 85, 100, 100]]);
    expect(await page.evaluate(() => JSON.stringify((db.getSync(cle('echellesTemplates'), []) || []).filter((x) => x.id === 'ECHELLE_IDME_DEPART')))).toBe(avant);

    // un code qui change emmène le seuil ; un niveau ajouté reste hors de la base
    await page.locator('#de-code-2').fill('DV');
    await page.locator('#de-code-2').press('Tab');
    await expect.poll(async () => (await lEchelle(page)).seuilSuffisance).toBe('DV');
    await bouton(ecran(page), 'Ajouter un niveau').click();
    await expect(page.locator('#de-code-5')).toBeFocused();
    expect((await lEchelle(page)).niveaux.length).toBe(5);
    await ecran(page).getByRole('button', { name: 'Retirer le niveau 6' }).click();
    await expect(page.locator('#de-code-5')).toHaveCount(0);

    // la fiche : la chaîne en tête, et ce qui s'y écrit revient ici
    await page.evaluate(() => window.DemarcheEchelle.voirLaFiche('niveaux'));
    await expect(page.locator('#nomEchelleTemplate')).toHaveValue('Mon échelle');
    await expect(page.locator('#conception-echelle-performance > .dg-tete .bc-etape')).toHaveCount(3);
    await page.evaluate((id) => window.modifierNiveauEchelle(id, 1, 'nom', 'Écrit dans la fiche'), copie.id);
    await page.locator('.dg-tete .bc-etape').first().click();
    await expect(page.locator('#de-nom-1')).toHaveValue('Écrit dans la fiche');

    await page.evaluate((id) => modifierEtAnnoncer(cle('evaluationsSauvegardees'), (l) => l.concat([{ id: 'EV2', etudiantDA: '9990002', productionId: 'P1', echelleId: id, niveauFinal: 'M' }]), []), copie.id);
    await page.evaluate(() => window.DemarcheEchelle.aller('niveaux'));
    await expect(ecran(page)).toContainText('Cette échelle a déjà servi');
    await expect(ecran(page).locator('input')).toHaveCount(0);
    await capture(page, 'e-a-servi');
    expect(erreurs).toEqual([]);
});

test('avec une IA : le fichier du skill revient dans l’ordre ; un mauvais fichier n’écrit rien', async ({ page }) => {
    const erreurs = await ouvrir(page, { largeur: 390 });
    await commencer(page, 'Obtenir le guide pour mon IA');
    await expect(ecran(page).locator('[data-zone-skills-ia="echelle"]')).toBeVisible();
    const deposer = (texte) => page.locator('#de-fichier').setInputFiles({ name: 'echelle.json', mimeType: 'application/json', buffer: Buffer.from(texte) });
    const avant = await nbEchelles(page);
    await deposer('{ "grilles": [] }');
    await expect(ecran(page).locator('.vs-erreur')).toContainText('ne trouve pas d’échelle');
    const niveau = (code, nom, min, max, valeurCalcul) => ({ code, nom, description: `${nom} <img src=x onerror=alert(1)>`, min, max, valeurCalcul });
    await deposer(JSON.stringify({ echelles: [{ id: 'ECH_D', nom: 'Échelle de l’atelier', niveaux: [niveau('R', 'Réussi', 60, 100, 90), niveau('E', 'En cours', 0, 59, 40)], seuilSuffisance: 'R', seuilMaitrise: 'R' }] }));
    await expect(ecran(page)).toContainText('Le fichier est lu.');
    await expect(page.locator('#de-code-0')).toHaveValue('E');
    await expect(ecran(page).locator('img[src="x"]')).toHaveCount(0);
    expect(await nbEchelles(page)).toBe(avant + 1);
    expect((await lEchelle(page)).id).not.toBe('ECH_D');   // jamais par-dessus une échelle en place
    expect((await coches(page)).slice(0, 2)).toEqual([true, true]);
    for (const etape of ['niveaux', 'nombres', 'employer']) { await page.evaluate((e) => window.DemarcheEchelle.aller(e), etape); expect(await debordement(page)).toBeLessThanOrEqual(0); await capture(page, `e-mobile-${etape}`); }
    expect(erreurs).toEqual([]);
});

test('« Par standards » : les valeurs sans les pourcentages, le niveau « sans donnée », toutes les cibles ; jamais après une inscription', async ({ page }) => {
    const erreurs = await ouvrir(page, { standards: true });
    await expect(bloc(page)).toContainText('Tes valeurs et tes seuils');
    await commencer(page, 'Voir l’échelle');
    await expect(ecran(page).getByRole('button', { name: /^Partir de cette échelle/ })).toHaveCount(1);
    await ecran(page).getByRole('button', { name: /Par standards/ }).click();
    await bouton(ecran(page), 'Étape suivante : tes valeurs et tes seuils').click();
    await expect(page.locator('[id^="de-min-"]')).toHaveCount(0);
    await expect(ecran(page)).not.toContainText('Intégrité académique');
    await expect(page.locator('#de-sansDonnee')).toHaveValue('0');
    await page.locator('#de-seuilSuffisance').selectOption('2');
    await page.locator('#de-seuilMaitrise').selectOption('3');
    await page.locator('#de-sansDonnee').selectOption('aucun');
    await expect(page.locator('#de-reste')).toContainText('un niveau « sans donnée » qui compte pour 0 %');
    await page.locator('#de-sansDonnee').selectOption('0');
    await page.locator('#de-valeurCalcul-1').fill('30');
    await page.locator('#de-valeurCalcul-1').press('Tab');
    await expect.poll(async () => ((await lEchelle(page)) || { niveaux: [] }).niveaux.slice(0, 3).map((n) => [n.min, n.max])).toEqual([[0, 14.99], [15, 39.99], [40, 62.49]]);
    await capture(page, 'e-standards-nombres');
    await bouton(ecran(page), 'Étape suivante : relire et employer').click();
    await expect(ecran(page)).toContainText('Ta pratique emploie « Échelle <i>du département</i> ».');
    await capture(page, 'e-standards-adopter');
    await bouton(ecran(page), 'Adopter cette échelle').click();
    await expect(ecran(page)).toContainText('est en service.');
    const id = (await lEchelle(page)).id;
    const conf = async () => (await donnees(page, 'pratiquesConfigurables')).find((p) => p.id === 'PRAT').configuration;
    expect(await conf()).toMatchObject({ echelleId: id, niveauSansDonnee: '0', ensembleCiblesId: 'ENSC' });

    // adoptée, le code « sans donnée » change : la pratique suit ; retiré, elle garde l'échelle complète
    await page.evaluate(() => window.DemarcheEchelle.aller('niveaux'));
    await page.locator('#de-code-0').fill('X');
    await page.locator('#de-code-0').press('Tab');
    await expect.poll(async () => (await conf()).niveauSansDonnee).toBe('X');
    await ecran(page).getByRole('button', { name: 'Retirer le niveau X' }).click();
    await expect(page.locator('#de-code-0')).toHaveValue('1');
    expect((await lEchelle(page)).niveaux[0].code).toBe('X');
    await capture(page, 'e-standards-retire');

    // une autre échelle, alors qu'un niveau est inscrit avec la première : pas de remplacement ici
    await page.evaluate(async (echelleId) => {
        await window.InscriptionsCibles.inscrire([{ da: '9990001', ensembleId: 'ENSC', cibleId: 'C1', niveau: '3', echelleId, date: '2026-12-30' }]);
        window.sauvegarderDonneesSelonMode('echelleEnChantier', null, { discret: true });
        window.afficherSection('accueil');
    }, id);
    expect((await donnees(page, 'inscriptionsCibles')).length).toBe(1);
    await commencer(page, 'Voir l’échelle');
    await ecran(page).getByRole('button', { name: /Par standards/ }).click();
    await page.evaluate(() => window.DemarcheEchelle.aller('nombres'));
    await page.locator('#de-seuilSuffisance').selectOption('2');
    await page.locator('#de-seuilMaitrise').selectOption('3');
    await expect.poll(async () => (await coches(page))[1]).toBe(true);
    await page.evaluate(() => window.DemarcheEchelle.aller('employer'));
    await expect(ecran(page)).toContainText('Une autre échelle sert déjà');
    await expect(bouton(ecran(page), 'Adopter cette échelle')).toHaveCount(0);
    expect((await conf()).echelleId).toBe(id);
    await capture(page, 'e-standards-refus');
    expect(erreurs).toEqual([]);
});
