import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// LOT « NIVEAU SANS SEUILS » (10 nov. 2026) — rapport : `plans de travail/RAPPORT-2026-11-10-niveau-sans-seuils.md`.
// Ce que la VUE ÉTENDUE fait d'un niveau ajouté en vue simple (une valeur, aucun seuil) et d'une note au-dessus de 100.
// Le parcours est celui de la mesure, PAR L'INTERFACE : une classe collée, un modèle, un niveau « Exemplaire » qui vaut
// 110, deux productions, quatre étudiant·es. Noms fictifs. Aucune mesure pendant une transition, aucun rechargement.
// Écrit et éprouvé sous Chromium (session cloud) ; le verdict WebKit se prend sur le Mac.

const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const LISTE = '9990001, Albatros, Ada\n9990002, Baobab, Boréal\n9990003, Cormoran, Chloé\n9990004, Dahlia, Dario';

async function classeNoteeAvecUnNiveauAjoute(page, { nomDuPlusHaut = null } = {}) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    // Sous un banc, l'application s'ouvre en vue étendue ; ce parcours commence en vue simple, comme un nouvel arrivant.
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);

    await page.locator('#simple-accueil-contenu [data-param="classe"]').click();
    await page.fill('#vs-liste', LISTE);
    await page.locator('#simple-classe-contenu [data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toHaveText('Classe créée : 4 étudiant·es.');

    await page.locator('.navigation-vue-simple [data-onglet="simple-pratique"]').click();
    // ↻ lot « points » (29 nov. 2026) : « Choisir la cumulative » installe une cumulative EN POINTS. Ce banc éprouve un NIVEAU :
    // il passe par une hybride avec reprise, réglée « En niveaux », le seul chemin de l'écran vers une pratique par niveaux.
    await page.locator('[data-action="VueSimple.choisirFamille"][data-param="hybride"]').click();
    await page.locator('#vs-hybride-reprise').check();
    await page.locator('#vs-hybride-creer').click();
    await page.locator('#vs-bloc-inscription [data-action="VueSimple.regler"]').click();
    await page.locator('input[name="vs-inscription"][value="niveaux"]').check();
    await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
    await page.locator('#vs-bloc-reprise [data-action="VueSimple.regler"]').click();
    await page.locator('#vs-reprise-offerte').uncheck();
    await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
    await page.locator('#vs-bloc-niveaux [data-action="VueSimple.regler"]').click();
    await page.locator('[data-action="VueSimple.niveauGeste"][data-param="ajouter"]').click();
    const rangee = page.locator('.vs-niveau-rangee').nth(5);
    await rangee.locator('.vs-n-code').fill('X');
    await rangee.locator('.vs-n-nom').fill('Exemplaire');
    await rangee.locator('.vs-n-valeur').fill('110');
    if (nomDuPlusHaut) await page.locator('.vs-niveau-rangee').nth(4).locator('.vs-n-nom').fill(nomDuPlusHaut);
    await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
    await expect(page.locator('#simple-pratique-contenu .vs-succes')).toBeVisible();

    await page.locator('.navigation-vue-simple [data-onglet="simple-resultats"]').click();
    for (const nom of ['Production 1', 'Production 2']) {
        await page.locator('#simple-resultats-contenu [data-action="VueSimple.ouvrirProduction"]').first().click();
        await page.fill('#vs-production-nom', nom);
        await page.fill('#vs-production-date', '2026-11-02');
        await page.locator('[data-action="VueSimple.ajouterProduction"]').click();
        await expect(page.locator('#vs-tableau-hote .tn-production-titre', { hasText: nom })).toBeVisible();
    }
    // Ada : X, X (110) · Boréal : E, M · Chloé : 0, 0 (0) · Dario : M, M (75)
    // ↻ 22 nov. 2026 : l'échelle de départ d'un trimestre neuf a « 0 – Aucun » en tête (avant : « PS – Préstructurel ») ;
    // « Mes niveaux » en est la copie, et la touche de Chloé devient « 0 ». Sa note reste 0.
    const saisies = ['xx', 'em', '00', 'mm'];
    for (let i = 0; i < saisies.length; i++) {
        await page.locator(`#vs-tableau-hote tbody tr:nth-child(${i + 1}) .tn-case`).first().focus();
        for (const lettre of saisies[i]) { await page.keyboard.press(lettre); await page.keyboard.press('ArrowRight'); }
    }
    const notes = page.locator('#vs-tableau-hote .tn-note-valeur');
    await expect(notes).toHaveText(['110', '87,5', '0', '75']);   // #1076 : Boréal (E, M) à 87,5, au dixième

    // ↻ 1.288, lot A (#1118) : SOLO et RàI sont éteints au départ dans une installation
    // neuve. La ligne « Distribution » de la barre de performance ne s'écrit qu'avec SOLO
    // et la phrase sur le seuil de maîtrise qu'avec le RàI (conditions d'avant ce lot) :
    // le banc coche les deux cases, comme l'enseignant·e.
    await page.evaluate(() => {
        window.definirPreference('afficherDescriptionsSOLO', true);
        window.definirPreference('activerRai', true);
    });
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-vue-etendue').click();
    await expect(page.locator('body')).not.toHaveClass(/vue-simple/);
    return erreurs;
}

/** L'échelle « Mes niveaux » de la pratique du groupe actif, telle qu'elle est en base. */
const echelleDuGroupe = () => {
    const groupe = window.db.getSync('groupeCoursActif');
    const pratique = window.db.getSync(window.cle('pratiquesConfigurables'), []).find((x) => x.id === groupe.pratiqueId);
    return window.db.getSync(window.cle('echellesTemplates'), []).find((x) => x.id === pratique.configuration.echelleId);
};

test.describe('niveau sans seuils — la vue étendue', () => {
    test('la répartition du Suivi range la note de 0 au plus bas niveau, celle de 110 au plus haut, et ne montre pas le niveau sans seuils', async ({ page }) => {
        const erreurs = await classeNoteeAvecUnNiveauAjoute(page);
        await page.evaluate(() => window.naviguerVers('suivi', 'groupe'));
        const suivi = page.locator('#suivi-groupe');
        // Mesuré avant ce lot : « Préstructurel : 0 • Exemplaire : 1 • … • Étendu : 1 » — l'étudiante à 0 dans le niveau
        // ajouté, l'étudiante à 110 nulle part.
        // ↻ 22 nov. 2026 : l'échelle de départ neuve a « 0 – Aucun » en tête, le non recevable, que la répartition écarte
        // par son code (calcul inchangé) ; la note de 0 se range donc au plus bas niveau À SEUILS, « Incomplet » (dès 0 %).
        await expect(suivi).toContainText('Distribution : Incomplet : 1 • Développement : 0 • Maîtrise : 1 • Étendu : 2');
        await expect(suivi).not.toContainText('Aucun :');
        await expect(suivi).not.toContainText('Exemplaire :');
        // ↻ 27 nov. 2026 (#1190) : la phrase lit les deux seuils de l'échelle. ↻ Le même jour (fiche 5 du lot « Suivi ») :
        // « Mes niveaux » née d'une échelle de départ porte D et M ; 110, 88 et 75 sont au seuil de maîtrise ou au-dessus.
        await expect(suivi).toContainText('3 étudiant·es (75 %) ont atteint ou dépassé le seuil de maîtrise.');
        expect(erreurs).toEqual([]);
    });

    test('un nom de niveau qui porte du balisage s\'affiche tel quel dans la répartition, sans devenir du HTML', async ({ page }) => {
        const erreurs = await classeNoteeAvecUnNiveauAjoute(page, { nomDuPlusHaut: 'Étendu <i id="piege">x</i>' });
        await page.evaluate(() => window.naviguerVers('suivi', 'groupe'));
        await expect(page.locator('#suivi-groupe')).toContainText('Étendu <i id="piege">x</i> : 2');
        await expect(page.locator('#piege')).toHaveCount(0);
        expect(erreurs).toEqual([]);
    });

    test('le niveau de la note globale, au profil, suit la même règle : 110 se lit au plus haut niveau, plus « hors échelle »', async ({ page }) => {
        const erreurs = await classeNoteeAvecUnNiveauAjoute(page);
        await page.evaluate(() => window.naviguerVers('suivi', 'profil'));
        await expect(page.locator('#suivi-profil')).toContainText('Note provisoire');
        // La lecture que le profil fait de la note, exécutée dans l'application sur ses vraies données (mesuré avant ce
        // lot : `niveau` absent, raison « hors-echelle »). L'écran qui l'affiche n'est pas regardé ici.
        const lu = await page.evaluate(() => {
            const lire = (da, pct) => { const l = window.lireNiveauNoteGlobale(da, pct); return [l.niveau ? l.niveau.code : null, l.raison]; };
            return { ada: lire('9990001', 110), dario: lire('9990004', 75), chloe: lire('9990003', 0) };
        });
        // ↻ 22 nov. 2026 : 0 % tombe dans la plage du « 0 – Aucun » (0 à 0) ; ce lecteur-ci ne l'écarte pas (calcul
        // inchangé ; la répartition, elle, range Chloé en « Incomplet » — écart rapporté au relais du 22 nov.).
        expect(lu).toEqual({ ada: ['E', null], dario: ['M', null], chloe: ['0', null] });
        expect(erreurs).toEqual([]);
    });

    test('le PDF de l\'échelle imprime un tiret pour la plage du niveau sans seuils, et les vraies plages des autres', async ({ page }) => {
        await classeNoteeAvecUnNiveauAjoute(page);
        const echelle = await page.evaluateHandle(echelleDuGroupe);
        const rangees = await page.evaluate((e) => {
            // Lu par un analyseur, sans rien écrire dans la page : l'aperçu est une chaîne HTML.
            const lu = new DOMParser().parseFromString(window.ExportPDF.apercuEchelle(e), 'text/html');
            return [...lu.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((td) => td.textContent.replace(/\s+/g, ' ').trim()));   // l'espace insécable devant « % » ramenée à une espace
        }, echelle);
        // ↻ 22 nov. 2026 : « 0 – Aucun » en tête (0 à 0, sans palier SOLO : « — »), « I » dès 0 % (échelle de départ neuve).
        // ↻ 29 nov. 2026 : « D » dès 60 % (échelle de départ neuve ; décision de Grégoire).
        expect(rangees.map((r) => r[0])).toEqual(['0', 'I', 'D', 'M', 'E', 'X']);
        expect(rangees[5]).toEqual(['X', 'Exemplaire', '—', '—']);
        expect(rangees[4][3]).toBe('85 % - 100 %');
        expect(rangees[0]).toEqual(['0', 'Aucun', '—', '0 % - 0 %']);
        expect(rangees.map((r) => r[3])).toEqual(['0 % - 0 %', '0 % - 59,99 %', '60 % - 74,99 %', '75 % - 84,99 %', '85 % - 100 %', '—']);
    });

    test('le partage ne refuse plus la valeur 110 du niveau ajouté', async ({ page }) => {
        await classeNoteeAvecUnNiveauAjoute(page);
        const echelle = await page.evaluateHandle(echelleDuGroupe);
        const refus = await page.evaluate((e) => {
            const verdict = window.partageValidation.validerPackage(window.partageFormat.construirePackage(e, { type: 'echelle' }));
            return { valeurs: e.niveaux.map((n) => n.valeurCalcul), champs: (verdict.erreurs || []).map((x) => x.champ) };
        }, echelle);
        expect(refus.valeurs).toContain(110);
        expect(refus.champs.filter((c) => /valeurCalcul/.test(c))).toEqual([]);
        // ⚠ CONNU, HORS DE CE LOT (inscrit au rapport) : ce paquet reste refusé pour une AUTRE raison — deux couleurs des
        // niveaux par défaut (`var(--niveau-attention-critique)`, 32 caractères) dépassent la limite de 30 du schéma.
        // Le jour où ce refus est levé, cette ligne rougit : c'est voulu, elle devient `toEqual([])`.
        expect(refus.champs.every((c) => /\.couleur$/.test(c))).toBe(true);
    });
});
