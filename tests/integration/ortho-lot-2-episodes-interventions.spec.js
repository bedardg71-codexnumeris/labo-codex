import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 3 déc. 2026 — ORTHOPÉDAGOGIE, LOT 2 : LE CHEMIN ENCHAÎNÉ, DEPUIS UN ESPACE VIDE (lots 1 et 2).
//
// Rapport : plans de travail/RAPPORT-2026-12-03-ortho-lot-2.md. « Gestes pour Grégoire » décrit ce même chemin, geste pour
// geste : c'est la trame de la présentation du 7 déc.
//
// Une personne seule crée le service, un processus, un dossier, une intervention, une séance rattachée, une observation
// avec un niveau, ferme l'épisode, en ouvre un nouveau, et relit le dossier. Joué quatre fois : à 1180 px et à 820 px de
// large, en clair et en sombre.
//
// Ce que le banc tient, en plus du lot 1 :
//   - l'épisode en cours dit sa date de début ; « Fermer l'épisode » propose la date du jour et le replie sous « Épisodes
//     fermés », lisible, sans geste ; « Ouvrir un nouvel épisode » en ouvre un ; rouvrir défait une fermeture ;
//   - l'intervention (un nom, le besoin, un début) ; la séance rattachée à l'inscription, et après coup ; la relecture par
//     intervention (ses séances, leurs observations) ; « Aucune intervention » d'office ;
//   - la banque : vide à la première intervention, le nom déjà employé offert à la seconde ;
//   - le triangle devant « 1 trace » et devant un épisode fermé : il s'ouvre, et reste ouvert après un autre geste ;
//   - le menu « Niveau » part sans choix : inscrire sans choisir est refusé ;
//   - un DA provisoire est dit « DA provisoire », sans son numéro ;
//   - le stock est à la version 2 (amendement C) ; aucun débordement ; boutons, menus et replis d'au moins 44 px ;
//   - (amendement C, trouvé à l'essai de Grégoire le 2 déc.) une observation sans séance reste dans l'épisode où elle a été
//     inscrite : fermer l'épisode et en ouvrir un le même jour ne la fait pas paraître dans le nouveau.
//
// Le drapeau des bancs (`navigator.webdriver`) est éteint, comme dans le banc du lot 1. Élèves, besoins, interventions et
// processus fictifs. Break-test (3 déc. 2026) : journal au rapport.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const CAPTURES = process.env.ORTHO_CAPTURES || '';
const INTERVENTION = 'Atelier de relecture guidée (fictif)';
const BESOIN = 'Relire son texte sans aide (besoin fictif).';

async function ouvrir(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    await page.clock.setFixedTime(new Date('2026-12-03T10:00:00'));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    return erreurs;
}

const capture = async (page, nom) => { if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: true }); };
const vue = (page) => page.locator('#orthopedagogie-hote');
const dossier = (page) => page.evaluate(() => Object.values(window.db.getSync('dossiersService', null).services)[0].dossiers[0]);

/** Rien ne déborde ; boutons, menus et titres de replis de la vue font au moins 44 px de haut. */
async function tientDansLaLargeur(page) {
    const mesure = await page.evaluate(() => ({
        deborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        dehors: Array.from(document.querySelectorAll('#orthopedagogie-hote *')).filter((el) => el.offsetParent !== null && el.getBoundingClientRect().right > window.innerWidth + 0.5)
            .map((el) => el.tagName + '.' + el.className).slice(0, 5),
        petits: Array.from(document.querySelectorAll('#orthopedagogie-hote button, #orthopedagogie-hote select, #orthopedagogie-hote summary'))
            .filter((b) => b.offsetParent !== null && Math.round(b.getBoundingClientRect().height) < 44).map((b) => b.tagName + ' ' + b.textContent.trim().slice(0, 30) + ' : ' + Math.round(b.getBoundingClientRect().height))
    }));
    expect(mesure.deborde).toBeLessThanOrEqual(0);
    expect(mesure.dehors).toEqual([]);
    expect(mesure.petits).toEqual([]);
}

/** Gestes 1 à 3 : l'espace vide s'ouvre en vue simple ; le menu mène à la vue étendue ; l'accueil crée le service. */
async function creerLeService(page, sombre) {
    await expect(page.locator('body')).toHaveClass(/vue-simple/);
    // Le thème : « mode-clair » sur le <body> quand il est clair (c'est le départ) ; sans elle, le sombre.
    await expect(page.locator('body')).toHaveClass(/mode-clair/);
    // ↻ 27 déc. 2026 : le thème est une ligne du menu (il a quitté la barre du haut) ; le choix referme le menu.
    if (sombre) { await page.locator('#entete-menu-bouton').click(); await page.locator('#btn-toggle-theme-nav').click(); await expect(page.locator('body')).not.toHaveClass(/mode-clair/); }
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-vue-etendue').click();
    await page.locator('.accueil-porte', { hasText: 'Tu offres un service d’aide ?' }).getByRole('button', { name: 'Commencer' }).click();
    await page.locator('#rencontres-dateDebut').fill('2026-08-24');
    await page.locator('#rencontres-dateFin').fill('2026-12-18');
    await page.locator('#rencontres-nomService').fill('Aide en français (fictif)');
    await page.locator('#rencontres-eleves').fill('Zoé Tremblay-Fictif\n2612345 ; Inventé ; Yan');
    await page.locator('[data-action="creerMonService"]').click();
    await expect(page.locator('body')).toHaveClass(/vue-ortho/);
}

/** Gestes 4 et 5 : un processus, puis le dossier de Zoé. */
async function processusEtDossier(page) {
    await page.locator('#ortho-navigation').getByRole('button', { name: 'Réglages du service' }).click();   // ↻ lot 3 (7 déc. 2026) : dans le bandeau
    await vue(page).getByRole('button', { name: 'Ajouter un processus' }).click();
    await vue(page).locator('#ortho-processus-nom').fill('Réviser son texte');
    await vue(page).locator('#ortho-processus-criteres').fill('Relit à voix haute');
    await vue(page).getByRole('button', { name: 'Enregistrer le processus' }).click();
    await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
    await vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: 'Zoé Tremblay-Fictif' }).getByRole('button', { name: 'Ouvrir le dossier' }).click();
    await expect(vue(page).locator('.ortho-nom-dossier')).toHaveText('Zoé Tremblay-Fictif');
}

async function ajouterIntervention(page, nom, besoin) {
    await vue(page).getByRole('button', { name: 'Ajouter une intervention' }).click();
    if (nom) await vue(page).locator('#ortho-intervention-nom').fill(nom);
    await vue(page).locator('#ortho-intervention-besoin').fill(besoin);
    await vue(page).getByRole('button', { name: 'Ajouter l\'intervention' }).click();
    await expect(vue(page).locator('.ortho-succes')).toHaveText('Intervention ajoutée.');
}

for (const cas of [{ nom: '1180-clair', width: 1180, height: 820, sombre: false }, { nom: '820-clair', width: 820, height: 1180, sombre: false },
    { nom: '1180-sombre', width: 1180, height: 820, sombre: true }, { nom: '820-sombre', width: 820, height: 1180, sombre: true }]) {
    test.describe(`Orthopédagogie, lots 1 et 2 — ${cas.nom}`, () => {
        test.use({ viewport: { width: cas.width, height: cas.height } });

        test('le chemin enchaîné : service, processus, dossier, intervention, séance rattachée, niveau, fermer, rouvrir un épisode neuf, relire', async ({ page }) => {
            const erreurs = await ouvrir(page);
            await creerLeService(page, cas.sombre);
            await processusEtDossier(page);

            // Geste 5 : le dossier montre l'épisode en cours, sa date de début, ses gestes ; le DA fabriqué est dit provisoire.
            await expect(vue(page).locator('#ortho-t-episode')).toHaveText('Épisode de service en cours');
            await expect(vue(page).locator('#ortho-episode-depuis')).toHaveText('Depuis le 3 décembre 2026.');
            await expect(vue(page).locator('#ortho-dossier-detail')).toHaveText('DA provisoire · Dossier ouvert le 3 décembre 2026.');
            await expect(vue(page).locator('#ortho-gestes-dossier button')).toHaveText(['Inscrire une séance', 'Inscrire une observation', 'Relever une production', 'Ajouter une intervention', 'Fermer l\'épisode']);   // ↻ 10 déc. 2026, ortho lot 4 : « Relever une copie »

            // Geste 6 : une intervention qui répond à un besoin. La banque est vide : aucune suggestion.
            await vue(page).getByRole('button', { name: 'Ajouter une intervention' }).click();
            await expect(vue(page).locator('#ortho-banque')).toHaveCount(0);
            await expect(vue(page).locator('#ortho-intervention-debut')).toHaveValue('2026-12-03');
            await expect(vue(page).locator('#ortho-intervention-fin')).toHaveValue('');
            await vue(page).locator('#ortho-intervention-nom').fill(INTERVENTION);
            await vue(page).locator('#ortho-intervention-besoin').fill(BESOIN);
            await tientDansLaLargeur(page);
            await capture(page, `${cas.nom}-1-nouvelle-intervention`);
            await vue(page).getByRole('button', { name: 'Ajouter l\'intervention' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Intervention ajoutée.');
            const intervention = vue(page).locator('#ortho-episode-en-cours .ortho-intervention', { hasText: INTERVENTION });
            await expect(intervention.locator('.ortho-besoin')).toContainText(BESOIN);
            await expect(intervention).toContainText('Depuis le 3 décembre 2026');
            await expect(intervention).toContainText('Aucune séance rattachée pour l\'instant.');

            // Geste 7 : une séance, rattachée à l'intervention. Le menu part sur « Aucune intervention ».
            await vue(page).getByRole('button', { name: 'Inscrire une séance' }).click();
            await expect(vue(page).locator('#ortho-seance-intervention')).toHaveValue('');
            await expect(vue(page).locator('#ortho-seance-intervention option')).toHaveText(['Aucune intervention', INTERVENTION]);
            await expect(vue(page).locator('#ortho-seance-avis')).toHaveCount(0);
            await vue(page).locator('#ortho-seance-intervention').selectOption({ label: INTERVENTION });
            await vue(page).locator('#ortho-seance-description').fill('Relecture d\'un paragraphe écrit la semaine passée.');
            await vue(page).getByRole('button', { name: 'Inscrire la séance' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Séance inscrite.');
            await expect(intervention.locator('.ortho-journal-titre')).toHaveText(['Séance du 3 décembre 2026']);

            // Geste 8 : une observation avec un niveau, dans cette séance. Le menu « Niveau » part sans choix : sans choix, refus.
            await intervention.getByRole('button', { name: 'Inscrire une observation dans cette séance' }).click();
            await expect(vue(page).locator('#ortho-observation-niveau')).toHaveValue('');
            await expect(vue(page).locator('#ortho-observation-niveau option').first()).toHaveText('Choisis…');
            await expect(vue(page).locator('#ortho-observation-niveau option').last()).toHaveText('Aucun niveau, une simple remarque');
            await vue(page).locator('#ortho-observation-processus').selectOption({ label: 'Réviser son texte' });
            await vue(page).locator('.ortho-critere', { hasText: 'Relit à voix haute' }).locator('input').check();
            await vue(page).getByRole('button', { name: 'Inscrire l\'observation' }).click();
            await expect(vue(page).locator('.ortho-erreur')).toHaveText('Choisis un niveau, ou « Aucun niveau, une simple remarque ».');
            await expect(vue(page).locator('.ortho-critere input')).toBeChecked();
            await tientDansLaLargeur(page);
            await vue(page).locator('#ortho-observation-niveau').selectOption({ label: 'Acquis' });
            await vue(page).getByRole('button', { name: 'Inscrire l\'observation' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Observation inscrite.');
            await expect(intervention.locator('.ortho-trace .ortho-niveau')).toHaveText(['Acquis']);
            const reviser = vue(page).locator('.ortho-processus-ligne', { hasText: 'Réviser son texte' });
            await expect(reviser.locator('[data-ortho="dernier-niveau"]')).toHaveText('Acquis');

            // Geste 9 : « 1 trace » porte le triangle, s'ouvre au toucher, et reste ouvert après un autre geste.
            const traces = reviser.locator('details.ortho-repli');
            await expect(traces.locator('summary .ortho-chevron')).toHaveText('▶');
            await expect(traces).not.toHaveAttribute('open', '');
            const angle = () => traces.locator('.ortho-chevron').evaluate((el) => getComputedStyle(el).transform);
            expect(await angle()).toBe('none');
            await traces.locator('summary').click();
            await expect(traces).toHaveAttribute('open', '');
            await expect.poll(angle).toBe('matrix(0, 1, -1, 0, 0, 0)');   // un quart de tour : il pointe vers le bas
            await expect(traces.locator('.ortho-trace')).toContainText('Séance du 3 décembre 2026');
            await tientDansLaLargeur(page);
            await capture(page, `${cas.nom}-2-episode-en-cours`);

            // Geste 10 : fermer l'épisode. La date du jour est proposée ; rien ne s'efface.
            await vue(page).getByRole('button', { name: 'Fermer l\'épisode' }).click();
            await expect(vue(page).locator('#ortho-date-unique')).toHaveValue('2026-12-03');
            await expect(vue(page).locator('#ortho-form-fermer')).toContainText('Rien ne s\'efface.');
            await vue(page).locator('#ortho-form-fermer').getByRole('button', { name: 'Fermer l\'épisode' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Épisode fermé. Il reste au dossier, sous « Épisodes fermés ».');
            await expect(vue(page).locator('#ortho-t-episode')).toHaveText('Aucun épisode de service en cours');
            await expect(traces).toHaveAttribute('open', '');   // le repli ouvert au geste 9 l'est encore
            await expect(vue(page).locator('#ortho-gestes-dossier button')).toHaveText(['Ouvrir un nouvel épisode', 'Rouvrir l\'épisode fermé le 3 décembre 2026', 'Inscrire une séance', 'Inscrire une observation', 'Relever une production']);   // ↻ 10 déc. 2026, ortho lot 4 : « Relever une copie »

            // Geste 11 : l'épisode fermé est replié, avec son triangle ; ouvert, il se relit par intervention, sans aucun geste.
            const ferme = vue(page).locator('#ortho-episodes-fermes details.ortho-episode-ferme');
            await expect(ferme).toHaveCount(1);
            await expect(ferme.locator('> summary')).toHaveText('▶Épisode de service du 3 décembre 2026 au 3 décembre 2026');
            await expect(ferme.locator('.ortho-intervention')).toBeHidden();
            await ferme.locator('> summary').click();
            await expect(ferme.locator('.ortho-intervention-nom')).toHaveText(INTERVENTION);
            await expect(ferme.locator('.ortho-seance-description')).toHaveText('Relecture d\'un paragraphe écrit la semaine passée.');
            await expect(ferme.locator('.ortho-trace .ortho-niveau')).toHaveText(['Acquis']);
            // ↻ 14 déc. 2026 (1.274.0, centre d'aide lot F) : un seul geste dans l'épisode fermé, « Copier le bilan » de cet épisode.
            await expect(ferme.locator('button, select')).toHaveCount(1);
            await expect(ferme.locator('button[data-action="VueOrthopedagogie.copierBilanIndividuel"]')).toHaveCount(1);
            await tientDansLaLargeur(page);
            await capture(page, `${cas.nom}-3-episode-ferme`);

            // Geste 12 : ouvrir un nouvel épisode.
            await vue(page).getByRole('button', { name: 'Ouvrir un nouvel épisode' }).click();
            await expect(vue(page).locator('#ortho-date-unique')).toHaveValue('2026-12-03');
            await vue(page).getByRole('button', { name: 'Ouvrir l\'épisode' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Épisode ouvert.');
            await expect(vue(page).locator('#ortho-t-episode')).toHaveText('Épisode de service en cours');
            await expect(vue(page).locator('#ortho-episode-en-cours')).toContainText('Rien d\'inscrit dans cet épisode pour l\'instant.');
            await expect(ferme).toHaveAttribute('open', '');

            // Geste 13 : la banque offre le nom déjà employé ; le toucher remplit le nom, pas le besoin.
            await vue(page).getByRole('button', { name: 'Ajouter une intervention' }).click();
            await expect(vue(page).locator('#ortho-banque .ortho-suggestion')).toHaveText([INTERVENTION]);
            await vue(page).locator('#ortho-banque .ortho-suggestion').click();
            await expect(vue(page).locator('#ortho-intervention-nom')).toHaveValue(INTERVENTION);
            await expect(vue(page).locator('#ortho-intervention-besoin')).toHaveValue('');
            await tientDansLaLargeur(page);
            await vue(page).locator('#ortho-intervention-besoin').fill('Relire un texte plus long (besoin fictif).');
            await vue(page).getByRole('button', { name: 'Ajouter l\'intervention' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Intervention ajoutée.');

            // Geste 14 : une séance inscrite SANS intervention, puis rattachée après coup par son menu.
            await vue(page).getByRole('button', { name: 'Inscrire une séance' }).click();
            await vue(page).locator('#ortho-seance-description').fill('Première séance du nouvel épisode.');
            await vue(page).getByRole('button', { name: 'Inscrire la séance' }).click();
            const enCours = vue(page).locator('#ortho-episode-en-cours');
            await expect(enCours.locator('[data-ortho-partie="seances"] .ortho-titre-partie')).toHaveText('Séances sans intervention');
            await expect(enCours.locator('.ortho-intervention')).toContainText('Aucune séance rattachée pour l\'instant.');
            await enCours.locator('[data-ortho-partie="seances"] .ortho-rattacher select').selectOption({ label: INTERVENTION });
            await expect(vue(page).locator('.ortho-succes')).toHaveText(`Séance rattachée à « ${INTERVENTION} ».`);
            await expect(enCours.locator('.ortho-intervention .ortho-seance-description')).toHaveText('Première séance du nouvel épisode.');
            await expect(enCours.locator('[data-ortho-partie="seances"]')).toHaveCount(0);
            await tientDansLaLargeur(page);
            await capture(page, `${cas.nom}-4-relecture`);

            // Geste 15 : relire. Aucune note ; le stock est à la version 1 ; recharger rend le même dossier.
            expect(await vue(page).innerText()).not.toMatch(/%|\/\s?100|\bnote\b/i);
            const lu = await page.evaluate(async () => { await window.db.flush(); const s = window.db.getSync('dossiersService', null); return { version: s.version, service: Object.values(s.services)[0] }; });
            expect(lu.version).toBe(2);   // ↻ 2 déc. 2026 (amendement C) : `episodeId` sur une observation sans séance
            const d = lu.service.dossiers[0];
            expect(d.episodes.map((e) => [e.debut, e.fin, e.interventions.length, e.seances.length])).toEqual([['2026-12-03', '2026-12-03', 1, 1], ['2026-12-03', null, 1, 1]]);
            expect(d.episodes[0].seances[0].interventionId).toBe(d.episodes[0].interventions[0].id);
            expect(d.episodes[1].seances[0].interventionId).toBe(d.episodes[1].interventions[0].id);
            expect(d.episodes[0].interventions[0]).toMatchObject({ nom: INTERVENTION, besoin: BESOIN, debut: '2026-12-03', fin: null });
            expect(lu.service.observations).toHaveLength(1);
            await page.reload();
            await attendreApplication(page);
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);
            // ↻ 8 déc. 2026 : un service qui a des dossiers s'ouvre sur son accueil ; « Dossiers » mène à la liste.
            await page.locator('#ortho-navigation button', { hasText: 'Dossiers' }).click();
            await vue(page).getByRole('button', { name: 'Relire le dossier' }).click();
            await expect(vue(page).locator('#ortho-episode-en-cours .ortho-intervention-nom')).toHaveText(INTERVENTION);
            await expect(vue(page).locator('#ortho-episodes-fermes details.ortho-episode-ferme')).toHaveCount(1);
            await expect(vue(page).locator('.ortho-processus-ligne [data-ortho="dernier-niveau"]')).toHaveText('Acquis');

            expect(erreurs).toEqual([]);
        });
    });
}

test.describe('Orthopédagogie, lot 2 — ce qui se défait, et les bords', () => {
    test.use({ viewport: { width: 820, height: 1180 } });

    test('rouvrir un épisode fermé par erreur ; terminer puis reprendre une intervention ; une séance sans épisode en cours en ouvre un et le dit ; un vrai DA se montre', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await creerLeService(page, false);
        await processusEtDossier(page);
        await ajouterIntervention(page, INTERVENTION, BESOIN);
        await vue(page).getByRole('button', { name: 'Inscrire une séance' }).click();
        await vue(page).locator('#ortho-seance-date').fill('2026-12-10');
        await vue(page).locator('#ortho-seance-description').fill('Séance datée de la semaine suivante.');
        await vue(page).getByRole('button', { name: 'Inscrire la séance' }).click();

        // Fermer avant la dernière séance : refusé, avec sa date ; le formulaire reste ouvert.
        await vue(page).getByRole('button', { name: 'Fermer l\'épisode' }).click();
        await vue(page).locator('#ortho-form-fermer').getByRole('button', { name: 'Fermer l\'épisode' }).click();
        await expect(vue(page).locator('.ortho-erreur')).toHaveText('Une séance de cet épisode est datée du 10 décembre 2026 : choisis une date de fin égale ou plus tardive.');
        await vue(page).locator('#ortho-date-unique').fill('2026-12-10');
        await vue(page).locator('#ortho-form-fermer').getByRole('button', { name: 'Fermer l\'épisode' }).click();
        await expect(vue(page).locator('#ortho-t-episode')).toHaveText('Aucun épisode de service en cours');
        const avant = await dossier(page);
        expect(avant.episodes[0].fin).toBe('2026-12-10');

        // Rouvrir : la fermeture est défaite, le dossier redevient celui d'avant.
        await vue(page).getByRole('button', { name: 'Rouvrir l\'épisode fermé le 10 décembre 2026' }).click();
        await expect(vue(page).locator('.ortho-succes')).toHaveText('Épisode rouvert.');
        await expect(vue(page).locator('#ortho-t-episode')).toHaveText('Épisode de service en cours');
        await expect(vue(page).locator('#ortho-episodes-fermes')).toHaveCount(0);
        const rouvert = await dossier(page);
        expect(rouvert).toEqual({ ...avant, episodes: [{ ...avant.episodes[0], fin: null }] });

        // Terminer l'intervention, puis la reprendre.
        const intervention = vue(page).locator('.ortho-intervention', { hasText: INTERVENTION });
        await intervention.getByRole('button', { name: 'Terminer l\'intervention' }).click();
        await expect(vue(page).locator('#ortho-form-terminer')).toContainText(`Terminer « ${INTERVENTION} »`);
        await vue(page).locator('#ortho-form-terminer').getByRole('button', { name: 'Terminer', exact: true }).click();
        await expect(vue(page).locator('.ortho-succes')).toHaveText('Intervention terminée. Elle reste au dossier.');
        await expect(intervention).toContainText('Du 3 décembre 2026 au 3 décembre 2026');
        await expect(intervention).toContainText('Terminée');
        await tientDansLaLargeur(page);
        await intervention.getByRole('button', { name: 'Reprendre l\'intervention' }).click();
        await expect(vue(page).locator('.ortho-succes')).toHaveText('Intervention reprise.');
        await expect(intervention).toContainText('Depuis le 3 décembre 2026');
        expect((await dossier(page)).episodes[0].interventions[0].fin).toBe(null);

        // Fermer de nouveau ; une séance inscrite sans épisode en cours en ouvre un d'office, et l'écran le dit avant et après.
        await vue(page).getByRole('button', { name: 'Fermer l\'épisode' }).click();
        await vue(page).locator('#ortho-date-unique').fill('2026-12-10');
        await vue(page).locator('#ortho-form-fermer').getByRole('button', { name: 'Fermer l\'épisode' }).click();
        await vue(page).getByRole('button', { name: 'Inscrire une séance' }).click();
        await expect(vue(page).locator('#ortho-seance-avis')).toHaveText('Aucun épisode de service n\'est en cours. Inscrire cette séance en ouvrira un, à la date d\'aujourd\'hui.');
        await expect(vue(page).locator('#ortho-seance-intervention')).toHaveCount(0);
        await vue(page).locator('#ortho-seance-description').fill('Séance de reprise.');
        await vue(page).getByRole('button', { name: 'Inscrire la séance' }).click();
        await expect(vue(page).locator('.ortho-succes')).toHaveText('Séance inscrite. Un épisode de service s\'est ouvert aujourd\'hui.');
        await expect(vue(page).locator('#ortho-episode-depuis')).toHaveText('Depuis le 3 décembre 2026.');
        expect((await dossier(page)).episodes.map((e) => e.fin)).toEqual(['2026-12-10', null]);
        await tientDansLaLargeur(page);

        // AMENDEMENT C — le chemin de Grégoire (2 déc., 13 h 57) : une observation SANS séance dans l'épisode en cours ; fermer
        // l'épisode le jour même ; en ouvrir un le jour même. Le nouvel épisode est vide ; l'observation est restée dans l'ancien.
        await vue(page).locator('#ortho-btn-observation').click();
        await vue(page).locator('#ortho-observation-processus').selectOption({ label: 'Réviser son texte' });
        await vue(page).locator('#ortho-observation-niveau').selectOption({ label: 'Aucun niveau, une simple remarque' });
        await vue(page).locator('#ortho-observation-remarque').fill('Observation sans séance, inscrite avant la fermeture.');
        await vue(page).getByRole('button', { name: 'Inscrire l\'observation' }).click();
        await expect(vue(page).locator('#ortho-episode-en-cours [data-ortho-partie="observations"] .ortho-trace-texte')).toHaveText(['Observation sans séance, inscrite avant la fermeture.']);
        await vue(page).getByRole('button', { name: 'Fermer l\'épisode' }).click();
        await expect(vue(page).locator('#ortho-date-unique')).toHaveValue('2026-12-03');
        await vue(page).locator('#ortho-form-fermer').getByRole('button', { name: 'Fermer l\'épisode' }).click();
        await vue(page).getByRole('button', { name: 'Ouvrir un nouvel épisode' }).click();
        await expect(vue(page).locator('#ortho-date-unique')).toHaveValue('2026-12-03');
        await vue(page).getByRole('button', { name: 'Ouvrir l\'épisode' }).click();
        await expect(vue(page).locator('.ortho-succes')).toHaveText('Épisode ouvert.');
        await expect(vue(page).locator('#ortho-episode-en-cours')).toContainText('Rien d\'inscrit dans cet épisode pour l\'instant.');
        await expect(vue(page).locator('#ortho-episode-en-cours [data-ortho-partie]')).toHaveCount(0);
        const fermes = vue(page).locator('#ortho-episodes-fermes details.ortho-episode-ferme');
        await expect(fermes).toHaveCount(2);
        await fermes.first().locator('> summary').click();   // le plus récent des fermés : celui qu'on vient de fermer
        await expect(fermes.first().locator('[data-ortho-partie="observations"] .ortho-trace-texte')).toHaveText(['Observation sans séance, inscrite avant la fermeture.']);
        const range = await dossier(page);
        const observations = await page.evaluate(() => Object.values(window.db.getSync('dossiersService', null).services)[0].observations);
        expect(observations.map((o) => o.episodeId)).toEqual([range.episodes[1].id]);
        expect(range.episodes.map((e) => e.fin)).toEqual(['2026-12-10', '2026-12-03', null]);

        // Le second élève a donné son DA : il se montre tel quel.
        await vue(page).getByRole('button', { name: 'Tous les dossiers' }).click();
        await vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: 'Yan Inventé' }).getByRole('button', { name: 'Ouvrir le dossier' }).click();
        await expect(vue(page).locator('#ortho-dossier-detail')).toHaveText('DA 2612345 · Dossier ouvert le 3 décembre 2026.');
        expect(erreurs).toEqual([]);
    });
});
