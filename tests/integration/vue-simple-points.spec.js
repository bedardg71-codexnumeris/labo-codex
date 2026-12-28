import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// LA VUE SIMPLE NOTE AUSSI EN POINTS (29 nov. 2026). Rapport : `plans de travail/RAPPORT-2026-11-29-vue-simple-trois-familles.md`,
// section « LOT POINTS ». Les notes sont calculées À LA MAIN dans les commentaires, puis lues à l'écran : c'est l'application
// entière qui les rend (le tableau, le moteur cumulatif, le moteur par niveaux). Le même calcul est verrouillé sous Vitest,
// sur les moteurs réels (tests/unit/vue-simple-points-vrai-calcul.test.js) ; ce banc-ci éprouve ce que seul un navigateur
// dit : le champ de nombre d'une case, le clavier, le panneau de la reprise, « Annuler », le formulaire d'une production.
// Écrit et éprouvé sous Chromium (session cloud) ; le verdict WebKit se prend sur le Mac. Noms fictifs.

const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const LISTE = '9990001, Albatros, Ada\n9990002;Baobab;Boréal';

async function ouvrir(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    return erreurs;
}

const ecran = (page, nom) => page.locator(`#simple-${nom}-contenu`);
const allerA = async (page, nom) => { await page.locator(`.navigation-vue-simple [data-onglet="simple-${nom}"]`).click(); await expect(page.locator(`#section-simple-${nom}`)).toBeVisible(); };
const caseTn = (page, rangee, colonne) => page.locator(`#vs-tableau-hote tbody tr:nth-child(${rangee}) td.tn-cellule:nth-of-type(${colonne}) .tn-case`);
const notes = (page) => page.locator('#vs-tableau-hote .tn-note-valeur');
const cases = (page) => page.locator('#vs-tableau-hote .tn-case');

async function classe(page) {
    await ecran(page, 'accueil').locator('[data-param="classe"]').click();
    await page.fill('#vs-liste', LISTE);
    await ecran(page, 'classe').locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(ecran(page, 'classe').locator('.vs-succes')).toHaveText('Classe créée : 2 étudiant·es.');
    await allerA(page, 'pratique');
}

async function production(page, nom, points) {
    await allerA(page, 'resultats');
    await ecran(page, 'resultats').locator('[data-action="VueSimple.ouvrirProduction"]').first().click();
    await page.fill('#vs-production-nom', nom);
    if (points !== undefined) await page.fill('#vs-production-points', String(points));
    await page.locator('[data-action="VueSimple.ajouterProduction"]').click();
    await expect(page.locator('#vs-tableau-hote .tn-production-titre', { hasText: new RegExp(`^${nom}$`) })).toBeVisible();
}

/** Écrit un résultat dans une case en points : un toucher, le nombre, « Entrée ». */
async function ecrire(page, rangee, colonne, texte) {
    await caseTn(page, rangee, colonne).click();
    await page.locator('.tn-saisie').fill(texte);
    await page.keyboard.press('Enter');
    await expect(page.locator('.tn-saisie')).toHaveCount(0);
}

/** Écrit une reprise : le panneau, « Inscrire une reprise », le nombre, « Entrée ». */
async function reprendre(page, rangee, colonne, texte) {
    await caseTn(page, rangee, colonne).click();
    await page.locator('.tn-panneau [data-tn-geste="reprise"]').click();
    await page.locator('.tn-saisie').fill(texte);
    await page.keyboard.press('Enter');
    await expect(page.locator('.tn-saisie')).toHaveCount(0);
}

const pratiqueDuGroupe = (page) => page.evaluate(() => {
    const g = window.db.getSync('groupeCoursActif', null);
    const groupe = (window.db.getSync(window.cle('groupesCours'), []) || []).find((x) => x.id === g.id);
    const p = (window.db.getSync(window.cle('pratiquesConfigurables'), []) || []).find((x) => x.id === groupe.pratiqueId);
    return { nom: p.nom, type: p.type, inscription: p.configuration.inscription || null, selection: p.configuration.portfolio.methodeSelection, jetons: p.jetons, compte: p.configuration.repriseCompte || null, motif: window.familleDeduiteDeLaPratique(p).motif };
});
const copies = (page) => page.evaluate(async () => {
    await window.db.flush();
    return (window.db.getSync(window.cle('evaluationsSauvegardees'), []) || []).map((e) => ({ da: e.etudiantDA, production: e.productionNom, note: e.noteFinale, points: e.pointsInscrits, sur: e.pointsSur, niveau: e.niveauFinal, reprise: !!e.repriseDeId, compte: !e.remplaceeParId }));
});

async function reglerLaReprise(page, { offerte, compte }) {
    await allerA(page, 'pratique');
    await page.locator('#vs-bloc-reprise [data-action="VueSimple.regler"]').click();
    if (offerte !== undefined) await page.locator('#vs-reprise-offerte').setChecked(offerte);
    if (compte) await page.locator(`input[name="vs-reprise-compte"][value="${compte}"]`).check();
    await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
    await expect(ecran(page, 'pratique').locator('.vs-succes')).toContainText('Reprise enregistrée.');
}

test.describe('Vue simple · la cumulative en points', () => {
    test('« Choisir la cumulative » : des points par production, un nombre par case, la note du cumul ; le total, les bornes, « Annuler »', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await classe(page);
        await page.locator('[data-action="VueSimple.choisirFamille"][data-param="cumulative"]').click();

        // 1. Le réglage : la règle et la reprise ; ni « Tes niveaux », ni « L'inscription des résultats ».
        await expect(ecran(page, 'pratique').locator('.vs-intro').first()).toHaveText('Famille Cumulative');
        expect(await ecran(page, 'pratique').locator('.vs-bloc').evaluateAll((ns) => ns.map((n) => n.id))).toEqual(['vs-bloc-regle', 'vs-bloc-reprise']);
        await expect(page.locator('#vs-bloc-regle .vs-valeur')).toHaveText('La note additionne les points de toutes les productions évaluées.');
        expect(await pratiqueDuGroupe(page)).toMatchObject({ nom: 'Cumulative', type: 'sommative', inscription: 'points', selection: 'tous', jetons: { actif: false }, motif: 'tout-compte' });

        // 2. Une production demande ses points : un entier de 1 à 100, obligatoire.
        await allerA(page, 'resultats');
        await ecran(page, 'resultats').locator('[data-action="VueSimple.ouvrirProduction"]').first().click();
        await expect(page.locator('label[for="vs-production-points"]')).toHaveText('Points');
        await page.fill('#vs-production-nom', 'Travail 1');
        for (const refuse of ['', '0', '101', '12,5', 'abc']) {
            await page.fill('#vs-production-points', refuse);
            await page.locator('[data-action="VueSimple.ajouterProduction"]').click();
            await expect(page.locator('#vs-production-retour .vs-erreur')).toHaveText('Donne à la production un nombre de points : un entier de 1 à 100.');
        }
        expect(await page.evaluate(() => (window.db.getSync(window.cle('productions'), []) || []).length)).toBe(0);
        await page.fill('#vs-production-points', '20');
        await page.locator('[data-action="VueSimple.ajouterProduction"]').click();
        await production(page, 'Travail 2', 30);

        // 3. L'en-tête montre « /20 » ; le total, au-dessus du tableau, dit ce qui manque. La ligne ne bloque rien.
        await expect(page.locator('#vs-tableau-hote .tn-col-production')).toHaveText([/^Travail 1\/20/, /^Travail 2\/30/]);
        await expect(page.locator('#vs-total-points')).toHaveText('Total des productions : 50 points sur 100. Il manque 50 points pour arriver à 100.');
        // ↻ amendement 6 (29 nov. 2026) : la ligne du total est juste au-dessus du tableau, sous la rangée des boutons (plus avant le titre).
        expect(await page.evaluate(() => {
            const y = (s) => document.querySelector(s).getBoundingClientRect();
            return { dansLeTableau: !!document.querySelector('#vs-tableau-hote #vs-total-points'), sousLeTitre: y('#vs-total-points').top >= y('#vs-tableau-hote .tn-titre').bottom,
                sousLesBoutons: y('#vs-total-points').top >= y('#vs-tableau-hote .tn-gestes').bottom, auDessusDuTableau: y('#vs-total-points').bottom <= y('#vs-tableau-hote .tn-cadre').top };
        })).toEqual({ dansLeTableau: true, sousLeTitre: true, sousLesBoutons: true, auDessusDuTableau: true });
        await expect(page.locator('#vs-tableau-hote .tn-regle')).toHaveText('La note additionne les points de toutes les productions évaluées.');
        await expect(page.locator('#vs-tableau-hote .badge-type-pratique')).toHaveText('CUM');
        await expect(page.locator('#vs-tableau-hote .tn-repere')).toHaveCount(0);   // aucun niveau, aucune échelle

        // 4. Une case reçoit un nombre : le clavier numérique (décimal), la virgule acceptée.
        await caseTn(page, 1, 1).click();
        const champ = page.locator('.tn-saisie');
        await expect(champ).toBeFocused();
        await expect(champ).toHaveAttribute('inputmode', 'decimal');
        // ↻ amendement 6 (29 nov. 2026) : tout ce que le champ dit au clavier de l'iPad (chiffres et séparateur décimal, ni correction ni majuscules).
        expect(await champ.evaluate((n) => ({ type: n.type, pattern: n.getAttribute('pattern'), touche: n.getAttribute('enterkeyhint'), correction: n.getAttribute('autocorrect'), majuscules: n.getAttribute('autocapitalize'), orthographe: n.getAttribute('spellcheck'), taille: getComputedStyle(n).fontSize })))
            .toEqual({ type: 'text', pattern: '[0-9]*[.,]?[0-9]*', touche: 'done', correction: 'off', majuscules: 'off', orthographe: 'false', taille: '16px' });
        await champ.fill('15');
        await page.keyboard.press('Enter');
        await ecrire(page, 1, 2, '24');
        await ecrire(page, 2, 1, '12,5');
        // Ada : 15 + 24 = 39 points sur 50 → 78. Boréal : 12,5 sur 20 → 62,5, arrondi à 63.
        await expect(cases(page)).toHaveText(['15', '24', '12,5', '+']);
        await expect(notes(page)).toHaveText(['78', '62,5']);
        await expect(caseTn(page, 1, 1)).toHaveAttribute('aria-label', 'Ada Albatros, Travail 1 : 15 sur 20');
        expect((await copies(page)).find((c) => c.da === '9990001' && c.production === 'Travail 1')).toMatchObject({ note: 75, points: 15, sur: 20, niveau: '' });

        // 5. Hors bornes : rien n'est inscrit, l'écran le dit.
        for (const refuse of ['31', '-1', '12,55', 'vingt']) {
            await ecrire(page, 2, 2, refuse);
            await expect(page.locator('#vs-tableau-hote .tn-message')).toHaveText('Le résultat doit être entre 0 et 30.');
            await expect(caseTn(page, 2, 2)).toHaveText('+');
        }
        expect(await copies(page)).toHaveLength(3);
        await ecrire(page, 2, 2, '30');
        await expect(page.locator('#vs-tableau-hote .tn-message')).toHaveCount(0);
        await expect(notes(page)).toHaveText(['78', '85']);   // Boréal : 42,5 sur 50 → 85

        // 6. « Annuler » défait la dernière inscription ; un champ vidé retire le résultat ; « Annuler » le rend.
        await page.locator('#tn-annuler').click();
        await expect(cases(page)).toHaveText(['15', '24', '12,5', '+']);
        await ecrire(page, 1, 2, '');
        await expect(cases(page)).toHaveText(['15', '+', '12,5', '+']);
        await expect(notes(page)).toHaveText(['75', '62,5']);
        await page.locator('#tn-annuler').click();
        await expect(cases(page)).toHaveText(['15', '24', '12,5', '+']);

        // 7. Le clavier : un chiffre sur une case ouvre le champ ; Tab inscrit et passe à la case voisine ; Échap abandonne ;
        //    les flèches passent d'une case à l'autre ; Retour arrière vide la case.
        await caseTn(page, 2, 1).focus();
        await page.keyboard.press('ArrowRight');
        await expect(caseTn(page, 2, 2)).toBeFocused();
        await page.keyboard.press('2');
        await expect(page.locator('.tn-saisie')).toHaveValue('2');
        await page.keyboard.type('7');
        await page.keyboard.press('Shift+Tab');
        await expect(caseTn(page, 2, 2)).toHaveText('27');
        await expect(caseTn(page, 2, 1)).toBeFocused();
        await page.keyboard.press('Enter');
        await page.locator('.tn-saisie').fill('3');
        await page.keyboard.press('Escape');
        await expect(caseTn(page, 2, 1)).toHaveText('12,5');
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('Backspace');
        await expect(caseTn(page, 2, 2)).toHaveText('+');

        // 8. Toucher une autre case pendant qu'un champ est ouvert : le champ s'inscrit, l'autre case s'ouvre.
        await caseTn(page, 2, 2).click();
        await page.locator('.tn-saisie').fill('18');
        await caseTn(page, 1, 1).click();
        await expect(caseTn(page, 2, 2)).toHaveText('18');
        await expect(page.locator('.tn-saisie')).toBeFocused();
        await expect(page.locator('.tn-saisie')).toHaveValue('15');
        await page.keyboard.press('Escape');

        // 9. Le total : exact à 100, puis au-dessus.
        await production(page, 'Examen', 50);
        await expect(page.locator('#vs-total-points')).toHaveText('Total des productions : 100 points sur 100.');
        await production(page, 'Atelier', 10);
        await expect(page.locator('#vs-total-points')).toHaveText('Total des productions : 110 points sur 100. Le total dépasse 100 de 10 points.');

        // 10. Changer les points d'une production qui a des résultats : l'écran le dit, chaque résultat garde sa proportion.
        await page.locator('#vs-tableau-hote .tn-production-regler', { hasText: /^Travail 1$/ }).click();
        await expect(page.locator('#vs-production-formulaire .vs-note')).toHaveText('Cette production a déjà des résultats. Chaque résultat gardera la même proportion des points.');
        await expect(page.locator('#vs-production-points')).toHaveValue('20');
        await page.fill('#vs-production-points', '30');
        await page.locator('[data-action="VueSimple.enregistrerColonne"]').click();
        await expect(page.locator('#vs-tableau-hote .tn-col-production').first()).toHaveText(/^Travail 1\/30/);
        await expect(caseTn(page, 1, 1)).toHaveText('22,5');   // 15 sur 20 devient 22,5 sur 30
        await expect(caseTn(page, 2, 1)).toHaveText('18,8');   // 12,5 sur 20 = 62,5 % → 18,75 sur 30, montré à une décimale
        // Ada : 22,5 + 24 = 46,5 sur 60 → 77,5 (#1076 : au dixième). La copie n'est pas réécrite : elle porte toujours 75 %.
        await expect(notes(page).first()).toHaveText('77,5');
        expect((await copies(page)).find((c) => c.da === '9990001' && c.production === 'Travail 1')).toMatchObject({ note: 75, points: 15, sur: 20 });

        // 11. L'écran « Note finale » lit la même note ; l'export porte la pratique et la note arrondie.
        await allerA(page, 'note');
        await expect(ecran(page, 'note').locator('.vs-notes tbody tr th')).toHaveText(['Ada Albatros', 'Boréal Baobab']);
        await expect(ecran(page, 'note').locator('.vs-note-valeur').first()).toHaveText('77,5');
        const csv = await page.evaluate(() => {
            const x = window._exportResultats;
            const etudiants = window.obtenirEtudiantsCoursActif();
            const id = window.obtenirIdPratiqueActive();
            return x.genererCSVSynthese(etudiants, { pratiqueId: id, pratiqueCode: window.obtenirPratiqueParId(id).obtenirCode(), pratiqueNom: 'Cumulative', notesFinales: false }, window.simulerIndices);
        });
        expect(csv.split(/\r?\n/)[0]).toContain('Note finale (arrondie au dixième)');
        expect(csv).toMatch(/9990001;?[^\n]*Albatros[^\n]*SOM[^\n]*Cumulative[^\n]*77\.5[^\n]*provisoire/);
        expect(erreurs).toEqual([]);
    });
});

test.describe('Vue simple · l’hybride en points, et la reprise à deux résultats', () => {
    test('sans sélection : chaque production pèse ses points ; la reprise garde les deux résultats, le réglage dit lequel compte', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await classe(page);
        await page.locator('[data-action="VueSimple.choisirFamille"][data-param="hybride"]').click();
        await expect(ecran(page, 'pratique')).toContainText('Quand tu retiens des résultats, chaque résultat retenu compte selon les points de sa production.');
        await page.locator('#vs-hybride-reprise').check();
        await page.locator('#vs-hybride-creer').click();
        await expect(page.locator('#vs-bloc-regle')).toBeVisible();
        expect(await ecran(page, 'pratique').locator('.vs-bloc').evaluateAll((ns) => ns.map((n) => n.id))).toEqual(['vs-bloc-regle', 'vs-bloc-reprise', 'vs-bloc-inscription']);
        await expect(page.locator('#vs-bloc-inscription .vs-valeur')).toHaveText('En points');
        await expect(page.locator('#vs-bloc-reprise .vs-valeur').nth(1)).toHaveText('Quel résultat compte après une reprise ? Le meilleur des deux résultats');
        expect(await pratiqueDuGroupe(page)).toMatchObject({ nom: 'Hybride', type: 'sommative', inscription: 'points', motif: 'reprise', compte: null });

        await production(page, 'T1', 20); await production(page, 'T2', 30); await production(page, 'T3', 50);
        // Ada : 15 sur 20, 24 sur 30, 20 sur 50 → 59 sur 100 → 59.
        await ecrire(page, 1, 1, '15'); await ecrire(page, 1, 2, '24'); await ecrire(page, 1, 3, '20');
        await expect(notes(page).first()).toHaveText('59');
        // L'inscription ne change plus dès qu'un résultat est inscrit.
        await allerA(page, 'pratique');
        await expect(page.locator('#vs-bloc-inscription .vs-note')).toHaveText('Ce groupe a déjà des résultats : la façon d’inscrire un résultat ne change plus.');
        await expect(page.locator('#vs-bloc-inscription [data-action="VueSimple.regler"]')).toHaveCount(0);
        await allerA(page, 'resultats');

        // Toucher une case qui porte un résultat : « Modifier ce résultat » ou « Inscrire une reprise ».
        await caseTn(page, 1, 3).click();
        const panneau = page.locator('#vs-tableau-hote .tn-panneau');
        await expect(panneau.locator('.tn-panneau-titre')).toHaveText('Ada Albatros, T3');
        await expect(panneau.locator('[data-tn-geste]')).toHaveText(['Modifier ce résultat', 'Inscrire une reprise', 'Fermer']);
        await expect(panneau.locator('[data-tn-geste="modifier"]')).toBeFocused();
        await panneau.locator('[data-tn-geste="fermer"]').click();
        await expect(panneau).toHaveCount(0);
        // Une case vide s'écrit directement, sans panneau.
        await caseTn(page, 2, 1).click();
        await expect(page.locator('.tn-saisie')).toBeFocused();
        await page.keyboard.press('Escape');

        // Reprise de T3 : 35 sur 50 (meilleure). Reprise de T2 : 12 sur 30 (moins bonne).
        await reprendre(page, 1, 3, '35');
        await reprendre(page, 1, 2, '12');
        // Le meilleur des deux : 15 + 24 + 35 = 74 sur 100 → 74. La case montre le résultat qui compte, et la marque.
        await expect(cases(page).first()).toHaveText('15');
        await expect(caseTn(page, 1, 2)).toHaveText('24↻');
        await expect(caseTn(page, 1, 3)).toHaveText('35↻');
        await expect(notes(page).first()).toHaveText('74');
        await expect(page.locator('#vs-tableau-hote .tn-legende')).toContainText('↻ : une reprise est inscrite. Touche la case pour voir les deux résultats.');
        // Toucher la case montre les deux ; une seule reprise par production : « Inscrire une reprise » n'est plus offert.
        await caseTn(page, 1, 2).click();
        await expect(panneau.locator('.tn-panneau-resultats')).toHaveText('Premier résultat : 24 sur 30. Reprise : 12 sur 30.');
        // ↻ amendement 6 (29 nov. 2026) : avec deux résultats, chaque bouton dit lequel il modifie.
        await expect(panneau.locator('[data-tn-geste]')).toHaveText(['Modifier le premier résultat', 'Modifier la reprise', 'Fermer']);
        await panneau.locator('[data-tn-geste="fermer"]').click();
        const c1 = await copies(page);
        expect(c1).toHaveLength(5);
        expect(c1.filter((c) => c.production === 'T2').map((c) => [c.points, c.reprise, c.compte])).toEqual([[24, false, true], [12, true, false]]);

        // « Le résultat de la reprise » : 15 + 12 + 35 = 62. Les cinq copies restent ; seules les marques bougent.
        await reglerLaReprise(page, { compte: 'reprise' });
        await allerA(page, 'resultats');
        await expect(caseTn(page, 1, 2)).toHaveText('12↻');
        await expect(notes(page).first()).toHaveText('62');
        expect((await copies(page)).filter((c) => c.production === 'T2').map((c) => [c.points, c.reprise, c.compte])).toEqual([[24, false, false], [12, true, true]]);
        // Et retour au meilleur des deux : 74.
        await reglerLaReprise(page, { compte: 'meilleur' });
        await allerA(page, 'resultats');
        await expect(notes(page).first()).toHaveText('74');

        // « Modifier la reprise » : le champ s'ouvre sur le résultat de la reprise (12), pas sur celui que la case montre (24).
        // 12 → 27 sur 30, maintenant meilleure.
        await caseTn(page, 1, 2).click();
        await panneau.locator('[data-tn-geste="laReprise"]').click();
        await expect(page.locator('.tn-saisie')).toHaveValue('12');
        await page.locator('.tn-saisie').fill('27');
        await page.keyboard.press('Enter');
        await expect(caseTn(page, 1, 2)).toHaveText('27↻');
        await expect(notes(page).first()).toHaveText('77');   // 15 + 27 + 35
        // « Annuler » rend la reprise telle qu'elle était.
        await page.locator('#tn-annuler').click();
        await expect(caseTn(page, 1, 2)).toHaveText('24↻');
        await expect(notes(page).first()).toHaveText('74');

        // « Modifier le premier résultat » : le champ s'ouvre sur 24 ; 24 → 9, la reprise (12) devient la meilleure : 15 + 12 + 35 = 62.
        await caseTn(page, 1, 2).click();
        await panneau.locator('[data-tn-geste="premiere"]').click();
        await expect(page.locator('.tn-saisie')).toHaveValue('24');
        await page.locator('.tn-saisie').fill('9');
        await page.keyboard.press('Enter');
        await expect(caseTn(page, 1, 2)).toHaveText('12↻');
        await expect(notes(page).first()).toHaveText('62');
        expect((await copies(page)).filter((c) => c.production === 'T2').map((c) => [c.points, c.reprise, c.compte])).toEqual([[9, false, false], [12, true, true]]);
        // Vider le champ du premier résultat ne retire rien : sa reprise est là.
        await caseTn(page, 1, 2).click();
        await panneau.locator('[data-tn-geste="premiere"]').click();
        await page.locator('.tn-saisie').fill('');
        await page.keyboard.press('Enter');
        expect((await copies(page)).filter((c) => c.production === 'T2')).toHaveLength(2);
        // Remis à 24 : 74 de nouveau.
        await caseTn(page, 1, 2).click();
        await panneau.locator('[data-tn-geste="premiere"]').click();
        await page.locator('.tn-saisie').fill('24');
        await page.keyboard.press('Enter');
        await expect(notes(page).first()).toHaveText('74');

        // Une reprise inscrite, puis « Annuler » : la case revient à son premier résultat, la reprise n'est plus là.
        await reprendre(page, 1, 1, '19');
        await expect(caseTn(page, 1, 1)).toHaveText('19↻');
        await page.locator('#tn-annuler').click();
        await expect(caseTn(page, 1, 1)).toHaveText('15');
        expect((await copies(page)).filter((c) => c.production === 'T1')).toHaveLength(1);

        // Retirer la reprise de la pratique ne retire aucun résultat ni aucune reprise déjà inscrite ; la pratique redevient cumulative.
        await reglerLaReprise(page, { offerte: false });
        await expect(ecran(page, 'pratique').locator('.vs-succes')).toHaveText('Reprise enregistrée. Ta pratique est maintenant cumulative.');
        expect(await copies(page)).toHaveLength(5);
        await allerA(page, 'resultats');
        await expect(notes(page).first()).toHaveText('74');
        await expect(caseTn(page, 1, 3)).toHaveText('35↻');
        // Une case sans reprise se modifie de nouveau directement.
        await caseTn(page, 1, 1).click();
        await expect(page.locator('.tn-saisie')).toBeFocused();
        await page.keyboard.press('Escape');
        expect(erreurs).toEqual([]);
    });

    test('avec sélection : les résultats retenus comptent selon leurs points ; « Tous les résultats comptent » les fait tous compter', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await classe(page);
        await page.locator('[data-action="VueSimple.choisirFamille"][data-param="hybride"]').click();
        await page.locator('input[name="vs-hybride-selection"][value="meilleurs"]').check();
        await page.fill('#vs-hybride-nombre', '2');
        await page.locator('#vs-hybride-creer').click();
        await expect(page.locator('#vs-bloc-regle .vs-valeur')).toHaveText('La note retient les 2 meilleures productions.');
        expect(await pratiqueDuGroupe(page)).toMatchObject({ nom: 'Hybride', type: 'standards', inscription: 'points', selection: 'meilleurs', motif: 'retenu' });

        await production(page, 'T1', 20); await production(page, 'T2', 30); await production(page, 'T3', 50);
        // Ada : 20 sur 20 (100 %), 15 sur 30 (50 %), 10 sur 50 (20 %). Les 2 meilleurs, selon leurs points : 35 sur 50 = 70
        // (↻ 7 déc. 2026, décision de Grégoire du 4 déc. : avant, à parts égales, (100 + 50) ÷ 2 = 75).
        await ecrire(page, 1, 1, '20'); await ecrire(page, 1, 2, '15'); await ecrire(page, 1, 3, '10');
        await expect(cases(page)).toHaveText(['20', '15', '10', '+', '+', '+']);
        await expect(notes(page).first()).toHaveText('70');
        // Les deux retenus sont pleins, le troisième en contour.
        expect(await cases(page).evaluateAll((ns) => ns.slice(0, 3).map((n) => n.className.match(/tn-case--(plein|contour|vide)/)[1]))).toEqual(['plein', 'plein', 'contour']);
        await expect(page.locator('#vs-tableau-hote .badge-type-pratique')).toHaveText('HYB');
        // ↻ amendement 6 (29 nov. 2026) : quand la pratique retient une sélection, les points ne pèsent plus : la ligne du total ne paraît pas.
        await expect(page.locator('#vs-total-points')).toHaveCount(0);

        // « Tous les résultats comptent » : la pratique devient cumulative, le poids des points revient : 45 sur 100 → 45.
        await allerA(page, 'pratique');
        await page.locator('#vs-bloc-regle [data-action="VueSimple.regler"]').click();
        await page.locator('input[name="vs-regle"][value="tous"]').check();
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(ecran(page, 'pratique').locator('.vs-succes')).toHaveText('Règle enregistrée. Ta pratique est maintenant cumulative.');
        expect(await pratiqueDuGroupe(page)).toMatchObject({ nom: 'Cumulative', type: 'sommative', inscription: 'points', motif: 'tout-compte' });
        await allerA(page, 'resultats');
        await expect(notes(page).first()).toHaveText('45');
        await expect(page.locator('#vs-total-points')).toHaveText('Total des productions : 100 points sur 100.');   // tout compte : la ligne revient
        // « N dernières » (2) : 15 + 10 = 25 points sur 80 = 31,25 → 31 (↻ 7 déc. 2026 : avant, (50 + 20) ÷ 2 = 35).
        await allerA(page, 'pratique');
        await page.locator('#vs-bloc-regle [data-action="VueSimple.regler"]').click();
        await page.locator('input[name="vs-regle"][value="recents"]').check();
        await page.fill('#vs-regle-nombre', '2');
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(ecran(page, 'pratique').locator('.vs-succes')).toHaveText('Règle enregistrée. Ta pratique est maintenant hybride.');
        await allerA(page, 'resultats');
        await expect(notes(page).first()).toHaveText('31,3');
        await expect(page.locator('#vs-total-points')).toHaveCount(0);
        expect(await copies(page)).toHaveLength(3);   // aucun résultat n'a été réécrit par ces réglages
        expect(erreurs).toEqual([]);
    });

    test('en niveaux : « L’inscription des résultats » ramène le tableau d’avant ; la reprise garde les deux niveaux', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await classe(page);
        await page.locator('[data-action="VueSimple.choisirFamille"][data-param="hybride"]').click();
        await page.locator('#vs-hybride-reprise').check();
        await page.locator('#vs-hybride-creer').click();
        await page.locator('#vs-bloc-inscription [data-action="VueSimple.regler"]').click();
        await expect(page.locator('#vs-bloc-inscription legend')).toHaveText('Comment inscris-tu le résultat d’une production ?');
        await expect(page.locator('#vs-bloc-inscription label.vs-choix')).toHaveText(['En points', 'En niveaux']);
        await page.locator('input[name="vs-inscription"][value="niveaux"]').check();
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(ecran(page, 'pratique').locator('.vs-succes')).toHaveText('Inscription des résultats enregistrée.');
        expect(await ecran(page, 'pratique').locator('.vs-bloc').evaluateAll((ns) => ns.map((n) => n.id))).toEqual(['vs-bloc-regle', 'vs-bloc-reprise', 'vs-bloc-inscription', 'vs-bloc-niveaux']);
        expect(await pratiqueDuGroupe(page)).toMatchObject({ nom: 'Hybride', type: 'standards', inscription: null, motif: 'reprise' });
        await expect(page.locator('#vs-bloc-niveaux .vs-note').first()).toHaveText('Dans cette pratique, tu inscris le résultat d’une production en choisissant un niveau. Chaque niveau vaut un nombre de points, et ce sont ces points qui se cumulent.');

        // Le formulaire d'une production ne demande plus de points ; le tableau est celui des niveaux.
        await allerA(page, 'resultats');
        await ecran(page, 'resultats').locator('[data-action="VueSimple.ouvrirProduction"]').first().click();
        await expect(page.locator('#vs-production-points')).toHaveCount(0);
        await page.locator('[data-action="VueSimple.fermerProduction"]').click();
        await production(page, 'N1'); await production(page, 'N2');
        await expect(page.locator('#vs-total-points')).toHaveCount(0);
        await expect(page.locator('#vs-tableau-hote .tn-repere')).toHaveCount(1);
        // N1 : Maîtrise (75) au clavier, puis une reprise à Étendu (100). N2 : Étendu, repris à Développement (60).
        await caseTn(page, 1, 1).focus(); await page.keyboard.press('m');
        await caseTn(page, 1, 2).focus(); await page.keyboard.press('e');
        await expect(notes(page).first()).toHaveText('87,5');   // (75 + 100) ÷ 2 = 87,5 (#1076)
        const panneau = page.locator('#vs-tableau-hote .tn-panneau');
        const reprendreEnNiveau = async (colonne, code) => {
            await caseTn(page, 1, colonne).click();
            await panneau.locator('[data-tn-geste="reprise"]').click();
            await panneau.locator(`[data-tn-geste="niveau"][data-valeur="${code}"]`).click();
        };
        await reprendreEnNiveau(1, 'E');
        await reprendreEnNiveau(2, 'D');
        // Le meilleur des deux : Étendu et Étendu → 100.
        await expect(cases(page)).toHaveText(['E↻', 'E↻', '+', '+']);
        await expect(notes(page).first()).toHaveText('100');
        await caseTn(page, 1, 2).click();
        await expect(panneau.locator('.tn-panneau-resultats')).toHaveText('Premier résultat : Étendu. Reprise : Développement.');
        // ↻ amendement 6 (29 nov. 2026) : en niveaux aussi, deux boutons ; « Modifier le premier résultat » offre les niveaux, et ne touche pas la reprise.
        await expect(panneau.locator('[data-tn-geste]')).toHaveText(['Modifier le premier résultat', 'Modifier la reprise', 'Fermer']);
        await panneau.locator('[data-tn-geste="premiere"]').click();
        await panneau.locator('[data-tn-geste="niveau"][data-valeur="M"]').click();
        // ↻ 28 déc. 2026 : remplacer un résultat qui existe se confirme.
        await expect(panneau.locator('.tn-panneau-resultats')).toHaveText('Remplacer « Étendu » par « Maîtrise » ?');
        await panneau.locator('[data-tn-geste="confirmer"]').click();
        expect((await copies(page)).filter((c) => c.production === 'N2').map((c) => [c.niveau, c.reprise])).toEqual([['M', false], ['D', true]]);
        await page.locator('#tn-annuler').click();
        expect((await copies(page)).filter((c) => c.production === 'N2').map((c) => [c.niveau, c.reprise])).toEqual([['E', false], ['D', true]]);
        // Le résultat de la reprise : Étendu et Développement → (100 + 60) ÷ 2 = 80.
        // ↻ 29 nov. 2026 (assemblage de la 1.262.0) : la valeur suit l'échelle de départ semée, où « D » vaut 60 (65 avant, 83 attendu).
        await reglerLaReprise(page, { compte: 'reprise' });
        await allerA(page, 'resultats');
        await expect(cases(page)).toHaveText(['E↻', 'D↻', '+', '+']);
        await expect(notes(page).first()).toHaveText('80');
        expect(await copies(page)).toHaveLength(4);
        expect(erreurs).toEqual([]);
    });
});

// AMENDEMENT 6 (29 nov. 2026) — LE PANNEAU D'UNE CASE, SUR UN VRAI GROUPE. Trente personnes fictives : une case touchée en
// bas du tableau ne doit pas ouvrir un panneau hors de l'écran. Le panneau est ancré au bas de l'écran ; la page monte la
// case s'il la couvrait. Éprouvé aux trois largeurs, sur la dernière rangée, une rangée du milieu et la première.
test.describe('Vue simple · le panneau d’une case reste en vue avec trente étudiant·es', () => {
    const TRENTE = Array.from({ length: 30 }, (_, i) => `99900${String(i + 1).padStart(2, '0')}, Fictif${String(i + 1).padStart(2, '0')}, Personne`).join('\n');
    for (const taille of [{ nom: 'iPad en paysage', width: 1180, height: 820 }, { nom: 'iPad en portrait', width: 820, height: 1180 }, { nom: 'un téléphone', width: 390, height: 844 }]) {
        test(`${taille.nom} (${taille.width} × ${taille.height}) : le panneau et la case se voient ensemble ; le message d'une saisie refusée aussi`, async ({ page }) => {
            test.setTimeout(90000);
            await page.setViewportSize({ width: taille.width, height: taille.height });
            const erreurs = await ouvrir(page);
            await ecran(page, 'accueil').locator('[data-param="classe"]').click();
            await page.fill('#vs-liste', TRENTE);
            await ecran(page, 'classe').locator('[data-action="VueSimple.creerClasse"]').click();
            await expect(ecran(page, 'classe').locator('.vs-succes')).toHaveText('Classe créée : 30 étudiant·es.');
            await allerA(page, 'pratique');
            await page.locator('[data-action="VueSimple.choisirFamille"][data-param="hybride"]').click();
            await page.locator('#vs-hybride-reprise').check();
            await page.locator('#vs-hybride-creer').click();
            await production(page, 'T1', 20); await production(page, 'T2', 30);
            await expect(page.locator('#vs-tableau-hote tbody tr')).toHaveCount(30);

            const mesure = (rangee) => page.evaluate((r) => {
                const b = (n) => { const x = n.getBoundingClientRect(); return { haut: Math.round(x.top), bas: Math.round(x.bottom) }; };
                const case_ = document.querySelectorAll('#vs-tableau-hote tbody tr')[r - 1].querySelector('.tn-case, .tn-saisie');
                const zone = document.querySelector('#vs-tableau-hote .tn-zone-case > *');
                return { hauteur: window.innerHeight, zone: b(zone), case: b(case_) };
            }, rangee);
            for (const rangee of [30, 15, 1]) {
                await ecrire(page, rangee, 1, '10');
                await caseTn(page, rangee, 1).click();   // elle porte un résultat, la pratique offre la reprise : le panneau
                await expect(page.locator('#vs-tableau-hote .tn-panneau')).toBeVisible();
                const m = await mesure(rangee);
                expect(m.zone.haut, `rangée ${rangee} : le panneau est dans l'écran`).toBeGreaterThanOrEqual(0);
                expect(m.zone.bas, `rangée ${rangee} : le panneau est dans l'écran`).toBeLessThanOrEqual(m.hauteur);
                expect(m.case.haut, `rangée ${rangee} : la case est dans l'écran`).toBeGreaterThanOrEqual(0);
                expect(m.case.bas, `rangée ${rangee} : la case n'est pas sous le panneau`).toBeLessThanOrEqual(m.zone.haut);
                await expect(page.locator('#vs-tableau-hote .tn-panneau [data-tn-geste="modifier"]')).toBeInViewport();
                await page.locator('#vs-tableau-hote .tn-panneau [data-tn-geste="fermer"]').click();
            }
            // Une saisie refusée sur la dernière rangée : le message se voit sans faire défiler.
            await ecrire(page, 30, 2, '99');
            await expect(page.locator('#vs-tableau-hote .tn-message')).toHaveText('Le résultat doit être entre 0 et 30.');
            await expect(page.locator('#vs-tableau-hote .tn-message')).toBeInViewport();
            // La zone fermée ne laisse rien : la dernière rangée se touche encore.
            await ecrire(page, 30, 2, '21');
            await expect(page.locator('#vs-tableau-hote .tn-zone-case')).toHaveCount(0);
            await expect(caseTn(page, 30, 2)).toHaveText('21');
            expect(erreurs).toEqual([]);
        });
    }
});

// AMENDEMENT 7 (29 nov. 2026) — « ANNULER » APRÈS UN GESTE HORS DES CASES. Vu par Grégoire sur l'iPad (16 h 39) : un
// résultat inscrit, puis les points de la production changés, puis « Annuler » — le changement de points restait, et le
// résultat inscrit AVANT lui était retiré. « Annuler » ne défait que le dernier geste du tableau ; un geste qui écrit hors
// des cases n'entre pas dans sa mémoire. Il la vide donc : « Annuler » est grisé juste après, et aucun résultat ne part.
test.describe('Vue simple · « Annuler » ne saute pas par-dessus un geste fait hors des cases', () => {
    async function unResultat(page) {
        await ecran(page, 'accueil').locator('[data-param="classe"]').click();
        await page.fill('#vs-liste', '9990001, Albatros, Ada');
        await ecran(page, 'classe').locator('[data-action="VueSimple.creerClasse"]').click();
        await expect(ecran(page, 'classe').locator('.vs-succes')).toHaveText('Classe créée : 1 étudiant·e.');
        await allerA(page, 'pratique');
        await page.locator('[data-action="VueSimple.choisirFamille"][data-param="cumulative"]').click();
        await production(page, 'Prod 1', 51); await production(page, 'Prod 2', 49);
        await ecrire(page, 1, 1, '17');
        await expect(page.locator('#tn-annuler')).toBeEnabled();
    }
    const colonne = (page, nom) => page.locator('#vs-tableau-hote .tn-production-regler', { hasText: new RegExp(`^${nom}$`) });

    test('les trois gestes de Grégoire : 17 inscrit, les points de 51 à 60, « Annuler » — la case garde 20, « Annuler » est grisé', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await unResultat(page);
        await colonne(page, 'Prod 1').click();
        await page.fill('#vs-production-points', '60');
        await page.locator('[data-action="VueSimple.enregistrerColonne"]').click();
        await expect(caseTn(page, 1, 1)).toHaveText('20');   // 17 sur 51 = 33,33 % → 20 sur 60
        await expect(page.locator('#vs-total-points')).toHaveText('Total des productions : 109 points sur 100. Le total dépasse 100 de 9 points.');
        await expect(page.locator('#tn-annuler')).toBeDisabled();
        // Le bouton grisé ne fait rien ; le raccourci non plus (⌘Z sur Mac et iPad, Ctrl+Z ailleurs).
        await page.locator('#tn-annuler').click({ force: true });
        await caseTn(page, 1, 1).focus();
        await page.keyboard.press('Control+z');
        await page.keyboard.press('Meta+z');
        await expect(caseTn(page, 1, 1)).toHaveText('20');
        expect(await copies(page)).toHaveLength(1);
        // Un geste neuf au tableau se défait comme avant.
        await ecrire(page, 1, 2, '40');
        await expect(page.locator('#tn-annuler')).toBeEnabled();
        await page.locator('#tn-annuler').click();
        await expect(cases(page)).toHaveText(['20', '+']);
        expect(erreurs).toEqual([]);
    });

    const GESTES = {
        'renommer une production': async (page) => { await colonne(page, 'Prod 1').click(); await page.fill('#vs-production-nom', 'Prod A'); await page.locator('[data-action="VueSimple.enregistrerColonne"]').click(); },
        'ajouter une production': async (page) => { await production(page, 'Prod 3', 10); },
        'retirer une colonne vide': async (page) => { await colonne(page, 'Prod 2').click(); await page.locator('[data-action="VueSimple.retirerColonne"]').click(); await page.locator('.vs-question [data-action="VueSimple.retirerColonne"]').click(); await expect(page.locator('#vs-tableau-hote .tn-production-titre')).toHaveCount(1); },
        'changer la règle par « Régler »': async (page) => {
            await allerA(page, 'pratique');
            await page.locator('#vs-bloc-regle [data-action="VueSimple.regler"]').click();
            await page.locator('input[name="vs-regle"][value="meilleurs"]').check();
            await page.fill('#vs-regle-nombre', '1');
            await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
            await expect(ecran(page, 'pratique').locator('.vs-succes')).toContainText('Règle enregistrée.');
            await allerA(page, 'resultats');
        },
        'offrir la reprise par « Régler »': async (page) => { await reglerLaReprise(page, { offerte: true }); await allerA(page, 'resultats'); }
    };
    for (const [nom, geste] of Object.entries(GESTES)) {
        test(`après « ${nom} » : « Annuler » est grisé, le résultat inscrit avant reste`, async ({ page }) => {
            const erreurs = await ouvrir(page);
            await unResultat(page);
            await geste(page);
            await expect(page.locator('#tn-annuler')).toBeDisabled();
            await caseTn(page, 1, 1).focus();
            await page.keyboard.press('Control+z');
            await expect(caseTn(page, 1, 1)).toHaveText('17');
            expect(await copies(page)).toHaveLength(1);
            expect(erreurs).toEqual([]);
        });
    }

    test('sans geste hors des cases, « Annuler » défait toujours la dernière inscription, même après un détour par un autre écran', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await unResultat(page);
        await allerA(page, 'note');
        await allerA(page, 'resultats');
        await expect(page.locator('#tn-annuler')).toBeEnabled();
        await page.locator('#tn-annuler').click();
        await expect(caseTn(page, 1, 1)).toHaveText('+');
        expect(erreurs).toEqual([]);
    });
});
