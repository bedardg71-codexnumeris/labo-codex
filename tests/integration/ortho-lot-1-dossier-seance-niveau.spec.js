import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 2 déc. 2026 — ORTHOPÉDAGOGIE, LOT 1 : LE CHEMIN ENTIER, DEPUIS UN ESPACE VIDE.
//
// Rapport : plans de travail/RAPPORT-2026-12-02-ortho-lot-1.md (« Gestes pour Grégoire » décrit ce même chemin).
//
// Une personne seule : accueil › « Tu es orthopédagogue ? », crée le service, ouvre un dossier, inscrit une séance, pose
// un niveau sur un processus, pose une remarque sans séance, relit le dossier. Joué deux fois : à 1180 px de large
// (l'iPad à l'horizontale, le Mac) et à 820 px (l'iPad à la verticale).
//
// Ce que le banc tient :
//   - la vue d'orthopédagogie s'ouvre D'OFFICE quand le service devient le contexte actif, et de nouveau après un
//     rechargement ; rien ne la mémorise (aucune clé de `localStorage` ne la nomme) ;
//   - le menu ramène à la vue étendue ; Suivi › « Orthopédagogie » y montre la porte et les rencontres ; la porte ramène ;
//   - tout s'écrit dans la clé globale `dossiersService`, RIEN dans `<trimestre>_inscriptionsCibles` ni
//     `<trimestre>_ensemblesCibles` ;
//   - le dossier dit le DERNIER niveau inscrit, toutes les traces datées, et aucune note (ni « % », ni « /100 ») ;
//   - aucun débordement horizontal aux deux largeurs ; les boutons ont au moins 44 px de haut.
//
// La règle que vivent les utilisateurs : le drapeau des bancs (`navigator.webdriver`) est éteint, comme dans le banc de
// la vue simple. Avec lui, la vue ne s'ouvre pas d'office (les bancs des rencontres naviguent en vue étendue) : dernier essai.
//
// Élèves et processus fictifs. Break-test (2 déc. 2026) : journal en fin de fichier.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const ELEVES = 'Zoé Tremblay-Fictif\n9990002 ; Inventé ; Yan';
const CAPTURES = process.env.ORTHO_CAPTURES || '';

async function ouvrir(page, { pilote = false } = {}) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
    if (!pilote) await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    return erreurs;
}

const capture = async (page, nom) => { if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: true }); };
const vue = (page) => page.locator('#orthopedagogie-hote');
const stock = (page) => page.evaluate(() => window.db.getSync('dossiersService', null));

/** Aucun débordement horizontal de la page, et des boutons d'au moins 44 px dans la vue. */
async function tientDansLaLargeur(page) {
    const mesure = await page.evaluate(() => ({
        deborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        // Un ancêtre peut rogner ce qui dépasse sans que la page défile : chaque élément visible de la vue tient dans la fenêtre.
        dehors: Array.from(document.querySelectorAll('#orthopedagogie-hote *')).filter((el) => el.offsetParent !== null && el.getBoundingClientRect().right > window.innerWidth + 0.5)
            .map((el) => el.tagName + '.' + el.className).slice(0, 5),
        petits: Array.from(document.querySelectorAll('#orthopedagogie-hote button')).filter((b) => b.offsetParent !== null && Math.round(b.getBoundingClientRect().height) < 44)
            .map((b) => b.textContent.trim() + ' : ' + Math.round(b.getBoundingClientRect().height))
    }));
    expect(mesure.deborde).toBeLessThanOrEqual(0);
    expect(mesure.dehors).toEqual([]);
    expect(mesure.petits).toEqual([]);
}

/** Depuis un espace vide : la vue simple s'ouvre ; le menu mène à la vue étendue ; l'accueil porte la question. */
async function creerLeService(page) {
    await expect(page.locator('#aud')).toBeVisible();   // ↻ 30 déc. 2026 (accueil unique) : un espace vide s'ouvre sur l'accueil et sa démarche
    await expect(page.locator('#section-accueil')).toBeVisible();
    const porte = page.locator('.accueil-premiers-liens').getByRole('button', { name: 'Tu offres un service d’aide ?' });
    await porte.click();
    await expect(page.locator('#ortho-avant-service')).toBeVisible();   // ↻ 1er janv. 2027 : l'espace s'ouvre, plus Suivi
    await expect(page.locator('#orthopedagogie-hote #ortho-titre')).toHaveText('Espace services d’aide');
    await page.locator('#rencontres-dateDebut').fill('2026-08-24');
    await page.locator('#rencontres-dateFin').fill('2026-12-18');
    await page.locator('#rencontres-nomService').fill('Aide en français (fictif)');
    await page.locator('#rencontres-eleves').fill(ELEVES);
    await page.locator('[data-action="creerMonService"]').click();
    await expect(page.locator('body')).toHaveClass(/vue-ortho/);
    await expect(vue(page).locator('.ortho-titre')).toHaveText('Aide en français (fictif)');
}

for (const largeur of [{ nom: '1180', width: 1180, height: 820 }, { nom: '820', width: 820, height: 1180 }]) {
    test.describe(`Orthopédagogie, lot 1 — à ${largeur.nom} px de large`, () => {
        test.use({ viewport: { width: largeur.width, height: largeur.height } });

        test('le chemin entier : service, dossier, séance, niveau, remarque sans séance, relecture', async ({ page }) => {
            const erreurs = await ouvrir(page);
            await creerLeService(page);

            // La vue : aucune barre de la vue étendue, les deux élèves sans dossier, rien d'écrit encore.
            await expect(page.locator('.entete .navigation-principale')).toBeHidden();
            await expect(page.locator('.entete-bas')).toBeHidden();
            await expect(vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne')).toHaveCount(2);
            expect(await stock(page)).toBe(null);
            await tientDansLaLargeur(page);
            await capture(page, `${largeur.nom}-1-dossiers`);

            // Les processus d'abord, puis un niveau de l'échelle renommé. ↻ Lot 3 (7 déc. 2026) : « Réglages du service »,
            // dans le bandeau ; « Processus » et « Échelle » sont deux écrans de sa deuxième rangée.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Réglages du service' }).click();
            await expect(page.locator('#ortho-sous-navigation [aria-current="page"]')).toHaveText('Processus');
            await vue(page).getByRole('button', { name: 'Ajouter un processus' }).click();
            await vue(page).locator('#ortho-processus-nom').fill('Réviser son texte');
            await vue(page).locator('#ortho-processus-criteres').fill('Relit à voix haute\nRepère ses erreurs');
            await vue(page).getByRole('button', { name: 'Enregistrer le processus' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Processus enregistré.');
            await vue(page).getByRole('button', { name: 'Ajouter un processus' }).click();
            await vue(page).locator('#ortho-processus-nom').fill('Planifier son écrit');
            await vue(page).getByRole('button', { name: 'Enregistrer le processus' }).click();
            await expect(vue(page).locator('#ortho-liste-processus .ortho-ligne')).toHaveCount(2);
            await page.locator('#ortho-sous-navigation').getByRole('button', { name: 'Échelle' }).click();
            await expect(vue(page).locator('#ortho-echelle .ortho-niveau-ligne')).toHaveCount(5);
            await vue(page).locator('[data-ortho-nom="2"]').fill('Y arrive avec aide');
            await vue(page).getByRole('button', { name: 'Enregistrer l\'échelle' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Échelle enregistrée.');
            await tientDansLaLargeur(page);
            await capture(page, `${largeur.nom}-2-processus-et-echelle`);

            // Ouvrir le dossier de Zoé : un épisode s'ouvre d'office, daté du jour.
            await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
            const ligneZoe = vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: 'Zoé Tremblay-Fictif' });
            await ligneZoe.getByRole('button', { name: 'Ouvrir le dossier' }).click();
            await expect(vue(page).locator('.ortho-nom-dossier')).toHaveText('Zoé Tremblay-Fictif');
            await expect(vue(page).locator('.ortho-dossier-tete')).toContainText('Dossier ouvert le 2 décembre 2026.');
            // ↻ 3 déc. 2026 (lot 2) : l'épisode a son bloc, sous la tête du dossier ; la relecture se fait par épisode.
            await expect(vue(page).locator('#ortho-episode-depuis')).toHaveText('Depuis le 2 décembre 2026.');
            await expect(vue(page).locator('[data-ortho="dernier-niveau"]')).toHaveText(['Aucun niveau inscrit', 'Aucun niveau inscrit']);

            // Inscrire une séance.
            await vue(page).getByRole('button', { name: 'Inscrire une séance' }).click();
            await expect(vue(page).locator('#ortho-seance-date')).toHaveValue('2026-12-02');
            await vue(page).locator('#ortho-seance-description').fill('Relecture d\'un paragraphe écrit la semaine passée.');
            await tientDansLaLargeur(page);
            await capture(page, `${largeur.nom}-3-nouvelle-seance`);
            await vue(page).getByRole('button', { name: 'Inscrire la séance' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Séance inscrite.');
            await expect(vue(page).locator('.ortho-journal-seance')).toHaveCount(1);

            // Poser un niveau sur un processus, dans la séance, avec un critère observé.
            await vue(page).getByRole('button', { name: 'Inscrire une observation dans cette séance' }).click();
            await expect(vue(page).locator('#ortho-observation-ou')).toHaveText('Dans la séance du 2 décembre 2026.');
            await expect(vue(page).locator('#ortho-observation-date')).toHaveCount(0);
            await vue(page).locator('#ortho-observation-processus').selectOption({ label: 'Réviser son texte' });
            await expect(vue(page).locator('.ortho-critere')).toHaveCount(2);
            await vue(page).locator('#ortho-observation-niveau').selectOption({ label: 'Y arrive avec aide' });
            await vue(page).locator('.ortho-critere', { hasText: 'Relit à voix haute' }).locator('input').check();
            await tientDansLaLargeur(page);
            await capture(page, `${largeur.nom}-4-nouvelle-observation`);
            await vue(page).getByRole('button', { name: 'Inscrire l\'observation' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Observation inscrite.');

            // Poser une remarque SANS séance, à une autre date ; un niveau plus bas ensuite, pour « le dernier ».
            await vue(page).locator('#ortho-btn-observation').click();
            await expect(vue(page).locator('#ortho-observation-ou')).toHaveText('Sans séance. Elle paraîtra à sa date dans le dossier.');
            await vue(page).locator('#ortho-observation-date').fill('2026-11-27');
            await vue(page).locator('#ortho-observation-processus').selectOption({ label: 'Planifier son écrit' });
            await vue(page).locator('#ortho-observation-niveau').selectOption({ label: 'Aucun niveau, une simple remarque' });   // ↻ lot 2 : un choix exprès
            await vue(page).locator('#ortho-observation-remarque').fill('Croisée au corridor : elle a fait un plan seule.');
            await vue(page).getByRole('button', { name: 'Inscrire l\'observation' }).click();
            await expect(vue(page).locator('.ortho-succes')).toHaveText('Observation inscrite.');
            await vue(page).locator('#ortho-btn-observation').click();
            await vue(page).locator('#ortho-observation-date').fill('2026-12-03');
            await vue(page).locator('#ortho-observation-processus').selectOption({ label: 'Réviser son texte' });
            await vue(page).locator('#ortho-observation-niveau').selectOption({ label: 'En apprentissage' });
            await vue(page).getByRole('button', { name: 'Inscrire l\'observation' }).click();

            // Relire le dossier : le DERNIER niveau (plus bas que le précédent), les traces datées, le journal par date.
            const reviser = vue(page).locator('.ortho-processus-ligne', { hasText: 'Réviser son texte' });
            await expect(reviser.locator('[data-ortho="dernier-niveau"]')).toHaveText('En apprentissage');
            await expect(reviser).toContainText('le 3 décembre 2026');
            await reviser.locator('summary').click();
            await expect(reviser.locator('.ortho-trace')).toHaveCount(2);
            await expect(reviser.locator('.ortho-trace').nth(1)).toContainText('Y arrive avec aide');
            await expect(reviser.locator('.ortho-trace').nth(1)).toContainText('Séance du 2 décembre 2026');
            await expect(reviser.locator('.ortho-trace').nth(1)).toContainText('Relit à voix haute');
            const planifier = vue(page).locator('.ortho-processus-ligne', { hasText: 'Planifier son écrit' });
            await expect(planifier.locator('[data-ortho="dernier-niveau"]')).toHaveText('Aucun niveau inscrit');
            await expect(vue(page).locator('.ortho-journal-titre')).toHaveText(['Séance du 2 décembre 2026']);
            await expect(vue(page).locator('[data-ortho-partie="observations"] .ortho-trace-date')).toHaveText(['3 décembre 2026', '27 novembre 2026']);
            const texteDuDossier = await vue(page).innerText();
            expect(texteDuDossier).not.toMatch(/%|\/\s?100|\bnote\b/i);
            await tientDansLaLargeur(page);
            await capture(page, `${largeur.nom}-5-relecture`);

            // Annuler la dernière observation : la précédente revient, la trace reste, barrée.
            const derniere = vue(page).locator('[data-ortho-partie="observations"] .ortho-trace', { hasText: '3 décembre 2026' });
            await derniere.getByRole('button', { name: 'Annuler' }).click();
            await derniere.getByRole('button', { name: 'Confirmer l\'annulation' }).click();
            await expect(reviser.locator('[data-ortho="dernier-niveau"]')).toHaveText('Y arrive avec aide');
            await expect(vue(page).locator('[data-ortho-partie="observations"] .ortho-trace-annulee')).toHaveCount(1);
            await expect(vue(page).locator('[data-ortho-partie="observations"] .ortho-trace-annulee')).toContainText('Annulée');

            // Où tout s'est écrit : la clé globale, et rien dans les clés du trimestre.
            const lu = await page.evaluate(async () => {
                await window.db.flush();
                const cles = await window.db.keys();
                return { stock: window.db.getSync('dossiersService', null),
                    // Les clés du TRIMESTRE ACTIF (`cle()`), pas celles du pack de démonstration (`demo_*`, présentes dans tout espace).
                    trimestreActif: window.cle('inscriptionsCibles'),
                    trimestre: ['inscriptionsCibles', 'ensemblesCibles', 'pratiquesConfigurables'].map((k) => window.cle(k)).filter((k) => {
                        const v = window.db.getSync(k, null); return Array.isArray(v) ? v.length > 0 : !!v; }),
                    // ↻ 14 déc. 2026 : `demo_dossiersService` vient du pack (le service fictif de la démo), comme les autres `demo_*`.
                    prefixees: cles.filter((k) => /dossiersService/.test(k) && k.indexOf('demo_') !== 0),
                    // Rien ne mémorise la vue : aucune clé à son nom, ni au choix de vue d'avant l'accueil unique.
                    local: Object.keys(window.localStorage).filter((k) => /ortho/i.test(k)),
                    choix: window.localStorage.getItem(window.VueSimpleDonnees.CLE_CHOIX) };
            });
            expect(lu.prefixees).toEqual(['dossiersService']);
            expect(lu.trimestreActif).toBe('a2026_inscriptionsCibles');
            expect(lu.trimestre).toEqual([]);
            expect(lu.local).toEqual([]);
            expect(lu.choix).toBe(null);
            expect(lu.stock.version).toBe(2);   // ↻ 2 déc. 2026 (amendement C)
            const service = Object.values(lu.stock.services)[0];
            expect(service.dossiers).toHaveLength(1);
            expect(service.dossiers[0].da).toMatch(/^9\d{6}$/);   // le DA provisoire de la liste, en attribut
            expect(service.dossiers[0].episodes[0].seances).toHaveLength(1);
            expect(service.observations.map((o) => o.type)).toEqual(['inscription', 'inscription', 'inscription', 'annulation']);
            expect(service.observations.every((o) => o.dossierId === service.dossiers[0].id && !('da' in o))).toBe(true);
            expect(service.observations.map((o) => o.seanceId)).toEqual([service.dossiers[0].episodes[0].seances[0].id, null, null, undefined]);

            // Recharger : la vue s'ouvre de nouveau d'office (déduite du contexte), le dossier se relit.
            await page.reload();
            await attendreApplication(page);
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);
            // ↻ 8 déc. 2026 : un service qui a des dossiers s'ouvre sur son accueil ; « Dossiers » mène à la liste.
            await page.locator('#ortho-navigation button', { hasText: 'Dossiers' }).click();
            await vue(page).getByRole('button', { name: 'Relire le dossier' }).click();
            await expect(vue(page).locator('.ortho-journal-titre')).toHaveCount(1);
            await expect(vue(page).locator('[data-ortho-partie="observations"] .ortho-trace')).toHaveCount(2);

            // Le menu ramène à la vue étendue ; Suivi › Orthopédagogie montre la porte et les rencontres ; la porte ramène.
            await page.locator('#entete-menu-bouton').click();
            // ↻ Lot 3, navigation et menu (7 déc. 2026) : le menu de la vue, décidé par Grégoire le 2 déc.
            await expect(page.locator('#entete-menu-panneau > button:visible .entete-menu-mot')).toHaveText(['Parcours assistés', 'Aide dans les pages', 'Explorer la démo', 'Aide', 'Signaler', 'Soutenir', 'Mode sombre', /^Espace enseignement/]);   // ↻ 14 déc. 2026 : la démo depuis la vue
            await page.locator('#menu-ortho-etendue').click();
            await expect(page.locator('body')).not.toHaveClass(/vue-ortho/);
            await expect(page.locator('#section-accueil')).toBeVisible();
            await page.evaluate(() => { window.afficherSection('suivi'); window.afficherSousSection('suivi-rencontres'); });
            await expect(page.locator('#ortho-porte')).toBeVisible();
            await expect(page.locator('#listeRencontres')).toBeAttached();
            await capture(page, `${largeur.nom}-6-vue-etendue-porte`);
            await page.locator('#ortho-porte').getByRole('button').click();
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);
            await expect(vue(page).locator('.ortho-titre')).toBeVisible();

            expect(erreurs).toEqual([]);
        });
    });
}

test('piloté par un banc (le drapeau allumé) : sur un service, Suivi montre les rencontres et la porte de Suivi y mène', async ({ page }) => {
    const erreurs = await ouvrir(page, { pilote: true });
    await page.evaluate(() => window.HoteOrthopedagogie.versVue());   // ↻ 1er janv. 2027 : hors d'un service, les trois questions sont dans l'espace
    await page.locator('#rencontres-dateDebut').fill('2026-08-24');
    await page.locator('#rencontres-dateFin').fill('2026-12-18');
    await page.locator('#rencontres-nomService').fill('Aide en français (fictif)');
    await page.locator('#rencontres-eleves').fill(ELEVES);
    await page.locator('[data-action="creerMonService"]').click();
    await expect(page.locator('body')).toHaveClass(/contexte-service/);
    await page.evaluate(() => { window.HoteOrthopedagogie.versEtendue(); window.afficherSection('suivi'); window.afficherSousSection('suivi-rencontres'); });
    await expect(page.locator('#sous-navigation')).toContainText('Services d’aide');
    await expect(page.locator('#sous-navigation')).not.toContainText('Interventions');
    await expect(page.locator('body')).not.toHaveClass(/vue-ortho/);
    await page.locator('#ortho-porte').getByRole('button').click();
    await expect(page.locator('body')).toHaveClass(/vue-ortho/);
    await expect(vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne')).toHaveCount(2);
    expect(erreurs).toEqual([]);
});

/*
 * BREAK-TEST (2 déc. 2026) — chaque altération a été faite dans le code, le banc lancé sous Chromium, le rouge constaté,
 * puis défaite. Journal : plans de travail/RAPPORT-2026-12-02-ortho-lot-1.md, § « Break-test ».
 */
