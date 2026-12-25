import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// ═══════════════════════════════════════════════════════════════════════════════════════════
// #1080 (3.114) et #1081 (4.45), 1.289 LOT A — LES NOTES D'UNE ÉCHELLE CORRIGÉE.
// Consigne : plans de travail/CONSIGNE-2026-12-22-corriger-son-materiel.md, lot A.
//
// Dans le vrai index.html : la fiche d'une échelle employée par des évaluations verrouillées.
//   · rien ne paraît tant que les notes s'accordent au calcul actuel ;
//   · la valeur d'un niveau changée : la ligne paraît avec le bon compte, et aucune note n'a bougé ;
//   · la fenêtre : rien de coché, le bouton inactif ; une case cochée, une seule note change,
//     l'évaluation reste verrouillée, son journal porte l'avant et l'après ; la ligne suit ;
//   · un code renommé : l'évaluation est montrée à part, sans case ;
//   · le mode anonymisé ne montre aucun nom réel ;
//   · un trimestre clos : la liste se lit, le recalcul est refusé.
// Noms fictifs. `CAPTURES_1080=<dossier>` écrit les captures (1180 et 820, clair et sombre).
// ═══════════════════════════════════════════════════════════════════════════════════════════

const CAPTURES = process.env.CAPTURES_1080 || '';
const capture = async (page, nom) => { if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, nom + '.png') }); };

async function ouvrir(page) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push('pageerror: ' + e.message));
    await suivreLesReactions(page);
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    return erreurs;
}

async function semer(page, trimestre) {
    await page.evaluate(async (trimestre) => {
        if (trimestre) {
            // security-ok: jeu d'essai littéral d'un test, aucune source externe.
            window.trimestreActif = trimestre;
            window.db.setSync('trimestreActif', trimestre);
            window.db.setSync('trimestres', [{ id: trimestre, nom: 'Trimestre témoin', annee: 2026, session: 'A', actif: true }]);
        }
        const c = trimestre ? ((k) => trimestre + '_' + k) : window.cle;
        const niveaux = [
            { code: 'I', nom: 'Incomplet', min: 0, max: 59.99, valeurCalcul: 40, couleur: '#c0392b' },
            { code: 'D', nom: 'Développement', min: 60, max: 74.99, valeurCalcul: 65, couleur: '#e67e22' },
            { code: 'M', nom: 'Maîtrise', min: 75, max: 89.99, valeurCalcul: 80, couleur: '#2980b9' },
            { code: 'E', nom: 'Étendu', min: 90, max: 100, valeurCalcul: 95, couleur: '#27ae60' }
        ];
        const criteres = [{ id: 'CR_1080_A', nom: 'Contenu', type: 'holistique', ponderation: 50, description: '' },
            { id: 'CR_1080_B', nom: 'Organisation', type: 'holistique', ponderation: 30, description: '' },
            { id: 'CR_1080_C', nom: 'Langue', type: 'holistique', ponderation: 20, description: '' }];
        // security-ok: jeu d'essai littéral d'un test, aucune source externe.
        await db.set(c('grillesTemplates'), [{ id: 'GRILLE_1080', nom: 'Grille témoin', type: 'holistique', dansBibliotheque: true, criteres }]);
        // security-ok: jeu d'essai littéral d'un test, aucune source externe.
        await db.set(c('echellesTemplates'), [{ id: 'ECH_1080', nom: 'Échelle témoin', niveaux, seuilSuffisance: 'D', seuilMaitrise: 'M', dansBibliotheque: true }]);
        const eleves = [['T108001', 'Aurélie', 'Fictive'], ['T108002', 'Bastien', 'Inventé'], ['T108003', 'Camille', 'Témoin'], ['T108004', 'Damien', 'Exemple']];
        // security-ok: jeu d'essai littéral d'un test, aucune source externe.
        await db.set(c('groupeEtudiants'), eleves.map(([da, prenom, nom]) => ({ da, prenom, nom, groupe: '01' })));
        const ev = (i, n, note, niveau, plus) => Object.assign({
            id: 'EVAL_1080_' + i, etudiantDA: eleves[i][0], etudiantNom: eleves[i][1] + ' ' + eleves[i][2], groupe: '01',
            productionId: 'PROD_1080', productionNom: 'Analyse témoin', grilleId: 'GRILLE_1080', grilleNom: 'Grille témoin', echelleId: 'ECH_1080',
            dateEvaluation: '2026-11-10T14:00:00.000Z', statutRemise: 'evalue', statutIntegrite: 'recevable',
            criteres: criteres.map((cr, k) => ({ critereId: cr.id, critereNom: cr.nom, niveauSelectionne: n[k], ponderation: cr.ponderation, retroaction: '' })),
            noteFinale: note, niveauFinal: niveau, ponderationCouverte: 100, verrouillee: true, retroactionFinale: ''
        }, plus || {});
        // security-ok: jeu d'essai littéral d'un test, aucune source externe.
        await db.set(c('evaluationsSauvegardees'), [
            ev(0, ['M', 'M', 'D'], 77, 'M'),
            ev(1, ['M', 'D', 'D'], 72.5, 'D'),
            ev(2, ['D', 'D', 'D'], 65, 'D'),                          // sans « M » : jamais listée
            ev(3, ['M', 'M', 'M'], 80, 'M', { verrouillee: false })   // non verrouillée : jamais listée
        ]);
    }, trimestre || null);
}

async function ouvrirLaFiche(page) {
    await page.evaluate(() => naviguerVers('conception', 'echelle-performance'));
    await attendreRepos(page);
    await page.evaluate(async () => { await chargerEchellePourModif('ECH_1080'); });
    await attendreRepos(page);
    // Le rappel de sauvegarde paraît sur un espace semé sans codex : hors du lot, il couvrirait la fiche.
    await page.evaluate(() => {
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
        const o = document.getElementById('overlay-backup-reminder'); if (o) o.remove();
    });
}

async function changerChamp(page, index, champ, valeur) {
    const champEl = page.locator(`#tableauNiveauxEchelle [data-niveau-index="${index}"][data-champ="${champ}"]`);
    await champEl.fill(String(valeur));
    await champEl.dispatchEvent('change');
    await attendreRepos(page);
    await page.evaluate(() => { const o = document.getElementById('overlay-backup-reminder'); if (o) o.remove(); });
}

const notes = (page) => page.evaluate(() => (db.getSync(cle('evaluationsSauvegardees'), []) || []).map((e) => [e.id, e.noteFinale, e.niveauFinal, e.verrouillee]));
const LIGNE = '#ligneNotesEchelleCorrigee';
const FENETRE = '#overlay-notes-echelle-corrigee';

test.describe('#1080 (3.114) · la fiche d\'une échelle corrigée', () => {
    test.use({ viewport: { width: 1180, height: 820 } });

    test('la ligne, la fenêtre, une seule case cochée, le journal', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await semer(page);
        await ouvrirLaFiche(page);
        await expect(page.locator(LIGNE)).toBeHidden();

        const avant = await notes(page);
        await changerChamp(page, 2, 'valeurCalcul', 82);
        await expect(page.locator(LIGNE)).toBeVisible();
        await expect(page.locator('#texteNotesEchelleCorrigee')).toHaveText('2 évaluations verrouillées gardent une note différente de celle du calcul actuel.');
        expect(await notes(page), 'aucune note ne bouge avant le geste').toEqual(avant);
        await page.locator(LIGNE).scrollIntoViewIfNeeded();
        await capture(page, 'fiche-ligne-1180-clair');

        await page.locator(LIGNE + ' button').click();
        const fenetre = page.locator(FENETRE);
        await expect(fenetre).toBeVisible();
        await expect(fenetre.locator('tbody tr')).toHaveCount(2);
        await expect(fenetre.locator('tbody tr').nth(0)).toContainText('Aurélie Fictive');
        await expect(fenetre.locator('tbody tr').nth(0)).toContainText('77\u00A0%');
        await expect(fenetre.locator('tbody tr').nth(0)).toContainText('78,6\u00A0%');
        await expect(fenetre).toContainText('Les PDF déjà remis gardent l\'ancienne note.');
        expect(await fenetre.locator('tbody input:checked').count(), 'rien n\'est coché d\'avance').toBe(0);
        const recalculer = fenetre.getByRole('button', { name: 'Recalculer les évaluations cochées' });
        await expect(recalculer).toBeDisabled();
        await capture(page, 'fenetre-1180-clair');

        // « Tout cocher » coche et décoche tout ; puis une seule case.
        await fenetre.getByLabel('Tout cocher').check();
        expect(await fenetre.locator('tbody input:checked').count()).toBe(2);
        await fenetre.getByLabel('Tout cocher').uncheck();
        await expect(recalculer).toBeDisabled();
        await fenetre.locator('tbody input[data-evaluation-id="EVAL_1080_0"]').check();
        await expect(recalculer).toBeEnabled();
        await capture(page, 'fenetre-une-cochee-1180-clair');
        await recalculer.click();

        // Sans codex à jour, le codex est proposé d'abord.
        const codex = page.locator('#overlay-ui-dialogue');
        await expect(codex).toContainText('Recalculer ces évaluations remplace leur note remise.');
        await capture(page, 'codex-propose-1180-clair');
        await codex.getByRole('button', { name: /^Recalculer sans/ }).click();
        await expect(fenetre).toBeHidden();
        await attendreRepos(page);

        const apres = await notes(page);
        expect(apres[0][1]).toBeCloseTo(78.6, 9);
        expect(apres[0][3], 'elle reste verrouillée').toBe(true);
        expect(apres.slice(1), 'les autres ne changent pas').toEqual(avant.slice(1));
        const journal = await page.evaluate(() => db.getSync(cle('evaluationsSauvegardees'), [])[0].journal);
        expect(journal[journal.length - 1].action).toBe('note_recalculee');
        expect(journal[journal.length - 1].details.avant.noteFinale).toBe(77);
        await expect(page.locator('#texteNotesEchelleCorrigee')).toHaveText('1 évaluation verrouillée garde une note différente de celle du calcul actuel.');

        // Un code renommé : « D » devient « P ». Les évaluations qui portent « D » n'ont plus de note au calcul actuel.
        await changerChamp(page, 1, 'code', 'P');
        await page.locator(LIGNE + ' button').click();
        await expect(fenetre).toContainText('Sans note au calcul actuel');
        await expect(fenetre).toContainText('Le niveau « D » n\'a plus de valeur dans l\'échelle.');
        expect(await fenetre.locator('tbody input[type="checkbox"]').count(), 'aucune case pour une note qui ne se calcule plus').toBe(0);
        await capture(page, 'fenetre-sans-calcul-1180-clair');
        await fenetre.getByRole('button', { name: 'Fermer' }).click();
        expect(erreurs).toEqual([]);
    });

    test('le mode anonymisé ne montre aucun nom réel', async ({ page }) => {
        await ouvrir(page);
        await semer(page);
        await ouvrirLaFiche(page);
        await changerChamp(page, 2, 'valeurCalcul', 82);
        await page.evaluate(() => changerMode('anonymisation'));
        await attendreRepos(page);
        await page.evaluate(() => { window.NotesEchelleCorrigee.ouvrir('ECH_1080'); });   // sans attendre : la promesse est celle de la fermeture
        const fenetre = page.locator(FENETRE);
        await expect(fenetre.locator('tbody tr')).toHaveCount(2);
        const texte = await fenetre.innerText();
        for (const nom of ['Aurélie', 'Fictive', 'Bastien', 'Inventé']) expect(texte).not.toContain(nom);
        await capture(page, 'fenetre-anonymise-1180-clair');
    });

    test('un trimestre clos : la liste se lit, le recalcul est refusé', async ({ page }) => {
        await ouvrir(page);
        await semer(page, 't1080clos');
        expect(await page.evaluate(() => window.cle('evaluationsSauvegardees'))).toBe('t1080clos_evaluationsSauvegardees');
        await ouvrirLaFiche(page);
        await changerChamp(page, 2, 'valeurCalcul', 82);
        await expect(page.locator('#texteNotesEchelleCorrigee')).toHaveText('2 évaluations verrouillées gardent une note différente de celle du calcul actuel.');
        const avant = await notes(page);
        // Le trimestre est archivé APRÈS la correction : la règle de modes.js (`estTrimestreArchive`, sans « Permission d'écriture »).
        await page.evaluate(() => { window.estTrimestreArchive = () => true; document.body.classList.remove('mode-ecriture-temp'); });
        await page.evaluate(() => { window.NotesEchelleCorrigee.ouvrir('ECH_1080'); });   // sans attendre : la promesse est celle de la fermeture
        const fenetre = page.locator(FENETRE);
        await expect(fenetre.locator('tbody tr')).toHaveCount(2);
        await expect(fenetre).toContainText('Ce trimestre est clos : ces notes ne peuvent pas être recalculées.');
        await expect(fenetre.getByRole('button', { name: 'Recalculer les évaluations cochées' })).toHaveCount(0);
        expect(await fenetre.locator('tbody input:enabled').count()).toBe(0);
        await capture(page, 'fenetre-trimestre-clos-1180-clair');
        // Le geste lui-même refuse aussi, sans écrire ni proposer le codex, et le témoin le dit.
        const fait = await page.evaluate(async () => {
            const inv = window.NotesEchelleCorrigee.inventaire('ECH_1080');
            return window.NotesEchelleCorrigee.recalculer(inv.ecarts);
        });
        expect(fait).toBe(false);
        await expect(page.locator('#overlay-ui-dialogue')).toHaveCount(0);
        expect(await notes(page)).toEqual(avant);
    });
});

for (const [largeur, hauteur, theme] of [[820, 1180, 'clair'], [1180, 820, 'sombre'], [820, 1180, 'sombre']]) {
    test(`la fenêtre tient à ${largeur} px, thème ${theme} : rien ne dépasse, les cases ont 44 px`, async ({ page }) => {
        await page.setViewportSize({ width: largeur, height: hauteur });
        await ouvrir(page);
        await semer(page);
        // Le thème sombre : l'absence de `.mode-clair` sur le corps (modes.js).
        if (theme === 'sombre') await page.evaluate(() => { document.body.classList.remove('mode-clair'); });
        await ouvrirLaFiche(page);
        await changerChamp(page, 2, 'valeurCalcul', 82);
        await page.locator(LIGNE).scrollIntoViewIfNeeded();
        await capture(page, `fiche-ligne-${largeur}-${theme}`);
        await page.locator(LIGNE + ' button').click();
        const fenetre = page.locator(FENETRE + ' .modal-contenu');
        await expect(fenetre).toBeVisible();
        const boite = await fenetre.boundingBox();
        expect(boite.x).toBeGreaterThanOrEqual(0);
        expect(boite.x + boite.width).toBeLessThanOrEqual(largeur + 0.5);
        expect(boite.y + boite.height).toBeLessThanOrEqual(hauteur + 0.5);
        const cible = await page.locator(FENETRE + ' .notes-echelle-cible').first().boundingBox();
        expect(cible.width).toBeGreaterThanOrEqual(44);
        expect(cible.height).toBeGreaterThanOrEqual(44);
        const bouton = await page.locator(LIGNE + ' button').boundingBox();
        expect(bouton.height).toBeGreaterThanOrEqual(44);
        await capture(page, `fenetre-${largeur}-${theme}`);
    });
}
