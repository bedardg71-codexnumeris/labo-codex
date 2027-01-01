import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { versLEtape, commencerParLaNote } from './harness/etapes.js';
import { repondreAuxQuestions, repondreEtCreer } from './harness/questions-de-la-pratique.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// VUE SIMPLE — LES TROIS FAMILLES DE PRATIQUES (29 nov. 2026). Rapport :
// `plans de travail/RAPPORT-2026-11-29-vue-simple-trois-familles.md`. Ce que chaque bouton installe, le garde-fou et les
// textes sont verrouillés sous Vitest (tests/unit/vue-simple-trois-familles.test.js, qui monte le vrai écran). Ce banc-ci
// éprouve ce que seul un navigateur dit : la case et le choix qui activent le bouton, le retour qui n'écrit rien, la
// mise en page (trois cartes côte à côte, empilées sur un écran étroit, aucun débordement) et ce que le moteur lit de
// la pratique créée. Écrit et éprouvé sous Chromium (session cloud) ; le verdict WebKit se prend sur le Mac.

const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const LISTE = '9990001, Albatros, Ada\n9990002;Baobab;Boréal';

async function ouvrir(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    // La règle que vivent les utilisateurs : sans le drapeau des bancs, une application vide s'ouvre en vue simple.
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    await commencerParLaNote(page);   // ↻ 31 déc. 2026 : l'espace vide s'ouvre sur « Débuter avec Luciole » ; ce banc juge « Construire une note »
    return erreurs;
}

const ecran = (page, nom) => page.locator(`#simple-${nom}-contenu`);
const allerA = async (page, nom) => versLEtape(page, nom);
const famille = (page, cle) => page.locator(`[data-action="VueSimple.choisirFamille"][data-param="${cle}"]`);

async function classePuisPratique(page) {
    await versLEtape(page, 'classe');
    await page.fill('#vs-liste', LISTE);
    await ecran(page, 'classe').locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(ecran(page, 'classe').locator('.vs-succes')).toHaveText('Classe créée : 2 étudiant·es.');
    await allerA(page, 'pratique');
}

/** Tout ce que l'application a écrit, sauf les témoins de sauvegarde : pour dire « rien n'a été écrit ». */
const magasin = (page) => page.evaluate(async () => {
    await window.db.flush();
    const t = (window.db.getSync('trimestres', []) || []).find((x) => x && x.actif);
    const lire = (k) => JSON.stringify(window.db.getSync(k, null));
    return ['pratiquesConfigurables', 'groupesCours', 'echellesTemplates', 'productions', 'modalitesEvaluation'].map((k) => lire(`${t.id}_${k}`)).join('|');
});

const pratiqueDuGroupe = (page) => page.evaluate(() => {
    const g = window.db.getSync('groupeCoursActif', null);
    const groupe = (window.db.getSync(window.cle('groupesCours'), []) || []).find((x) => x.id === g.id);
    const p = (window.db.getSync(window.cle('pratiquesConfigurables'), []) || []).find((x) => x.id === groupe.pratiqueId) || null;
    return p ? { pratique: p, famille: window.familleDeduiteDeLaPratique(p), jetons: window.configJetonsResolueDeLaPratique(p) } : null;
});

test.describe('Vue simple · les trois familles de pratiques', () => {
    test('l’écran des familles, puis l’hybride : le bouton attend une reprise ou une sélection ; la pratique créée est lue « Hybride » partout', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await classePuisPratique(page);

        // 1. L'écran des familles : le titre, la ligne du seuil, trois cartes, trois étiquettes de la MÊME couleur.
        const pratique = ecran(page, 'pratique');
        await expect(pratique.locator('.vs-titre')).toHaveText('Comment veux-tu construire la note de ton cours ?');
        await expect(pratique.locator('.vs-familles-seuil')).toHaveText('Dans les trois familles, la note finale est chiffrée, et le cours est réussi à partir de 60 %.');
        await expect(pratique.locator('.vs-famille-etiquette')).toHaveText(['Cumulative', 'Hybride', 'Alternative']);
        const couleurs = await pratique.locator('.vs-famille-etiquette').evaluateAll((ns) => ns.map((n) => getComputedStyle(n).backgroundColor));
        expect(new Set(couleurs).size).toBe(1);
        expect(couleurs[0]).toBe(await famille(page, 'hybride').evaluate((n) => getComputedStyle(n).backgroundColor));   // le bleu marine des boutons
        await expect(pratique.locator('.vs-famille-lignes dt')).toHaveText(['Ce qui compte', 'Reprise', 'La note', 'Ce qui compte', 'Reprise', 'La note', 'Ce qui compte', 'Reprise', 'La note']);
        await expect(pratique).not.toContainText(/niveau/i);

        // 2. « Choisir l'hybride » : rien n'est écrit ; sans reprise et sans sélection, la phrase, et le bouton inactif.
        const avant = await magasin(page);
        await famille(page, 'hybride').click();
        await expect(pratique.locator('.vs-titre')).toHaveText('Comment un résultat peut-il être révisé ?');
        const creer = page.locator('#vs-hybride-creer');
        const phrase = page.locator('#vs-hybride-cumulative');
        await expect(creer).toBeDisabled();
        await expect(phrase).toBeVisible();
        await expect(phrase).toHaveText('Sans reprise et sans sélection, ta pratique est cumulative.');
        await expect(page.locator('#vs-hybride-nombre-bloc')).toBeHidden();

        // 3. Une sélection suffit ; le nombre se demande alors. Décochée, on revient à l'état de départ. Une reprise suffit aussi.
        // ↻ amendement 4 : le champ du nombre arrive VIDE, juste sous le choix sélectionné ; le bouton attend un entier d'au moins 1.
        await page.locator('input[name="vs-hybride-selection"][value="recents"]').check();
        await expect(phrase).toBeHidden();
        await expect(page.locator('label[for="vs-hybride-nombre"]')).toHaveText('Nombre de productions retenues');
        await expect(page.locator('#vs-hybride-nombre')).toHaveValue('');
        await expect(creer).toBeDisabled();
        const sous = await page.evaluate(() => {
            const y = (n) => n.getBoundingClientRect().top;
            const radio = (v) => document.querySelector(`input[name="vs-hybride-selection"][value="${v}"]`);
            return y(radio('recents')) < y(document.getElementById('vs-hybride-nombre')) && y(document.getElementById('vs-hybride-nombre')) < y(radio('meilleurs'));
        });
        expect(sous).toBe(true);
        for (const [frappe, actif] of [['0', false], ['2', true]]) {
            await page.fill('#vs-hybride-nombre', frappe);
            // ↻ 31 déc. 2026 : le bouton attend aussi les questions communes ; la phrase dit lesquelles.
            await expect(creer).toBeDisabled();
            if (actif) await expect(page.locator('#vs-q-manque')).not.toContainText('nombre de productions'); else await expect(page.locator('#vs-q-manque')).toContainText('nombre de productions');
        }
        // Passer d'un choix à l'autre garde le nombre écrit, et le champ suit le choix.
        await page.locator('input[name="vs-hybride-selection"][value="meilleurs"]').check();
        await expect(page.locator('#vs-hybride-nombre')).toHaveValue('2');
        await expect(page.locator('input[name="vs-hybride-selection"][value="meilleurs"]')).toBeFocused();
        await expect(page.locator('#vs-hybride-nombre-bloc')).toHaveCount(1);
        await page.locator('input[name="vs-hybride-selection"][value="tous"]').check();
        await expect(creer).toBeDisabled();
        await expect(phrase).toBeVisible();
        await page.locator('#vs-hybride-reprise').check();
        await expect(phrase).toBeHidden();
        await repondreAuxQuestions(page);
        await expect(creer).toBeEnabled();
        await expect(page.locator('#vs-q-manque')).toHaveText('');

        // 4. Revenir aux familles sans créer : rien n'a été écrit.
        await page.locator('[data-action="VueSimple.retourFamilles"]').click();
        await expect(famille(page, 'cumulative')).toBeVisible();
        expect(await magasin(page)).toBe(avant);

        // 5. L'hybride, pour de bon : une reprise et les trois meilleurs résultats.
        await famille(page, 'hybride').click();
        await page.locator('#vs-hybride-reprise').check();
        await page.locator('input[name="vs-hybride-selection"][value="meilleurs"]').check();
        await page.fill('#vs-hybride-nombre', '3');
        await repondreEtCreer(page);
        await expect(page.locator('#vs-bloc-regle')).toBeVisible();
        await expect(pratique.locator('.vs-titre')).toHaveText('Ta pratique de notation');
        await expect(pratique.locator('.vs-intro').first()).toHaveText('Famille Hybride');   // ↻ amendement 4 : le nom répète la famille, elle ne s'affiche qu'une fois
        const r = await pratiqueDuGroupe(page);
        expect(r.pratique.nom).toBe('Hybride');
        // ↻ lot « points » (29 nov. 2026) : l'hybride naît EN POINTS, du modèle cumulatif ; elle retient, donc le moteur par niveaux la calcule.
        expect(r.pratique.inspireDe.sourceId).toBe('SOM-litterature');
        expect(r.pratique).toMatchObject({ type: 'standards', configuration: { inscription: 'points' } });
        expect(r.pratique.configuration.portfolio).toMatchObject({ methodeSelection: 'meilleurs', nombreARetenir: 3 });
        expect(r.famille).toMatchObject({ nom: 'Hybride', motif: 'retenu-et-reprise' });
        // ↻ jetons séparés (7 déc. 2026) : le bloc plat de la fiche, des reprises sans maximum et aucun délai.
        expect(r.pratique.jetons).toEqual({ actif: true, nombreDelai: 0, nombreReprise: null, delaiDuree: 2, delaiSurReprise: false, repriseOriginale: 'archiver', cibleeActif: true, cibleePlafond: '' });
        expect(r.pratique.configuration.jetons).toBeUndefined();
        expect(r.jetons).toMatchObject({ actif: true, delai: { nombre: 0 }, reprise: { sansMaximum: true } });

        // 5 bis. « La reprise », entre la règle et les niveaux : « Régler » la retire ; la pratique retient encore, elle reste hybride.
        const blocs = await pratique.locator('.vs-bloc').evaluateAll((ns) => ns.map((n) => n.id));
        expect(blocs).toEqual(['vs-bloc-regle', 'vs-bloc-reprise', 'vs-bloc-regles', 'vs-bloc-inscription']);   // ↻ lot « points » : en points, « Tes niveaux » ne paraît pas
        await expect(page.locator('#vs-bloc-reprise .vs-valeur').first()).toHaveText('Reprises permises, sans les compter.');   // ↻ lot « points » : une seconde ligne dit quel résultat compte
        await page.locator('#vs-bloc-reprise [data-action="VueSimple.regler"]').click();
        await page.locator('#vs-reprise-offerte').uncheck();
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(page.locator('#vs-bloc-reprise .vs-valeur')).toHaveText('Aucun jeton.');
        await expect(pratique.locator('.vs-intro').first()).toHaveText('Famille Hybride');
        expect((await pratiqueDuGroupe(page)).pratique.jetons).toMatchObject({ actif: false, nombreDelai: 0, nombreReprise: null });   // jetons séparés (7 déc. 2026)

        // 6. L'accueil dit la famille déduite.
        await allerA(page, 'accueil');
        await expect(page.locator('#aud .aud-etape-etat')).toHaveText(['2 étudiant·es', 'Hybride']);
        expect(erreurs).toEqual([]);
    });

    test('« Choisir la cumulative » pose les questions de la note, puis installe ; « Choisir l’alternative » offre deux pratiques et le retour', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await classePuisPratique(page);
        const pratique = ecran(page, 'pratique');

        const avant = await magasin(page);
        await famille(page, 'alternative').click();
        await expect(pratique.locator('.vs-titre')).toHaveText('Quelle pratique alternative veux-tu ?');
        await expect(pratique.locator('.vs-etape-titre')).toHaveText(['Par spécifications', 'Par standards']);
        await expect(pratique.locator('[data-action="VueSimple.choisirModele"]')).toHaveText(['Choisir les spécifications', 'Choisir les standards']);   // ↻ amendement 4
        // « Par standards », puis « Annuler » : retour aux deux pratiques ; puis retour aux familles. Rien n'est écrit.
        await pratique.locator('[data-action="VueSimple.choisirModele"][data-param="par-standards"]').click();
        await expect(page.locator('#vs-cibles-lignes')).toBeVisible();
        await page.locator('[data-action="VueSimple.annulerCreationCibles"]').click();
        await expect(pratique.locator('.vs-etape-titre')).toHaveText(['Par spécifications', 'Par standards']);
        await page.locator('[data-action="VueSimple.retourFamilles"]').click();
        expect(await magasin(page)).toBe(avant);

        await famille(page, 'cumulative').click();
        await repondreEtCreer(page);
        await expect(page.locator('#vs-bloc-regle')).toBeVisible();
        await expect(pratique.locator('.vs-intro').first()).toHaveText('Famille Cumulative');
        const r = await pratiqueDuGroupe(page);
        expect(r.pratique.nom).toBe('Cumulative');
        expect(r.pratique.configuration.portfolio.methodeSelection).toBe('tous');
        expect(r.pratique.jetons).toEqual({ actif: false });
        expect(r.famille).toMatchObject({ nom: 'Cumulative', motif: 'tout-compte' });

        // « La reprise » offerte à une cumulative : la ligne dit « Hybride », le nom reste « Cumulative » ; retirée, elle redevient cumulative.
        await page.locator('#vs-bloc-reprise [data-action="VueSimple.regler"]').click();
        await page.locator('#vs-reprise-offerte').check();
        await page.locator('input[name="vs-reprise-compte"][value="meilleur"]').check();   // ↻ 31 déc. 2026 : rien n'est choisi d'avance
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        // ↻ amendement 5 (29 nov. 2026) : le nom posé par l'application suit la famille ; le message le dit.
        await expect(pratique.locator('.vs-succes')).toHaveText('Jetons enregistrés. Ta pratique est maintenant hybride.');
        await expect(pratique.locator('.vs-intro').first()).toHaveText('Famille Hybride');
        expect((await pratiqueDuGroupe(page)).pratique.nom).toBe('Hybride');
        await expect(page.locator('#vs-bloc-niveaux')).toHaveCount(0);   // ↻ lot « points » : la cumulative est en points
        await page.locator('#vs-bloc-reprise [data-action="VueSimple.regler"]').click();
        await page.locator('#vs-reprise-offerte').uncheck();
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(pratique.locator('.vs-succes')).toHaveText('Jetons enregistrés. Ta pratique est maintenant cumulative.');
        await expect(pratique.locator('.vs-intro').first()).toHaveText('Famille Cumulative');
        expect((await pratiqueDuGroupe(page)).pratique.nom).toBe('Cumulative');

        // L'accueil montre l'avancement : deux coches, UN bouton plein (« Ouvrir le tableau »), aucun bouton grisé.
        await allerA(page, 'accueil');
        const etapes = page.locator('#aud .aud-etape');
        await expect(page.locator('#aud .aud-etape--faite')).toHaveCount(2);
        await expect(etapes.locator('.aud-bouton')).toHaveText(['Voir mes listes', 'Régler ma pratique', 'Ouvrir le tableau', 'Voir les notes']);
        await expect(etapes.locator('.aud-bouton.btn-principal')).toHaveText(['Ouvrir le tableau']);
        await expect(etapes.locator('.aud-bouton:disabled')).toHaveCount(0);
        await expect(etapes.locator('.aud-bouton.btn-neutre')).toHaveCount(3);   // ↻ amendement 5 (29 nov. 2026) : les boutons secondaires sont neutres (fond clair, bordure)
        await allerA(page, 'pratique');

        // « Changer de famille » ramène à l'écran des FAMILLES, pas à un écran intermédiaire.
        await expect(page.locator('[data-action="VueSimple.changerModele"]')).toHaveText('Changer de famille');
        await page.locator('[data-action="VueSimple.changerModele"]').click();
        await expect(pratique.locator('.vs-titre')).toHaveText('Comment veux-tu construire la note de ton cours ?');
        await expect(page.locator('[data-action="VueSimple.choisirFamille"]')).toHaveCount(3);
        expect(erreurs).toEqual([]);
    });

    for (const ecranTaille of [{ nom: 'iPad en paysage', width: 1180, height: 820, colonnes: 3 }, { nom: 'iPad en portrait', width: 820, height: 1180, colonnes: 1 }, { nom: 'un téléphone', width: 390, height: 844, colonnes: 1 }]) {
        test(`${ecranTaille.nom} (${ecranTaille.width} px) : ${ecranTaille.colonnes === 3 ? 'trois cartes côte à côte' : 'les cartes empilées'}, aucun débordement, des cibles de 44 px`, async ({ page }) => {
            await page.setViewportSize({ width: ecranTaille.width, height: ecranTaille.height });
            const erreurs = await ouvrir(page);
            await classePuisPratique(page);
            const gauches = await ecran(page, 'pratique').locator('.vs-etape').evaluateAll((ns) => ns.map((n) => Math.round(n.getBoundingClientRect().left)));
            expect(new Set(gauches).size).toBe(ecranTaille.colonnes);
            const deborde = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
            expect(await deborde()).toBeLessThanOrEqual(0);
            for (const cle of ['alternative', 'hybride']) {
                await famille(page, cle).click();
                expect(await deborde(), cle).toBeLessThanOrEqual(0);
                const hauteurs = await ecran(page, 'pratique').locator('button, label.vs-choix').evaluateAll((ns) => ns.filter((n) => n.offsetParent).map((n) => Math.round(n.getBoundingClientRect().height)));
                expect(Math.min(...hauteurs), cle).toBeGreaterThanOrEqual(44);
                await page.locator('[data-action="VueSimple.retourFamilles"]').click();
            }
            expect(erreurs).toEqual([]);
        });
    }
});
