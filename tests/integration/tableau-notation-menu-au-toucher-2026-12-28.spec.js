import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// TABLEAU DE NOTATION : LE MENU AU TOUCHER, ET LE TRIMESTRE CLOS (28 déc. 2026)
// =======================================================================
//
// Cas vécu par Grégoire sur l'iPad (1.307.0) : au tableau d'un trimestre clos, une case frôlée a affiché « Non
// enregistré », et il a cru sa note changée. Mesuré : rien n'était écrit. Sa demande (8 h 08 et 8 h 17) : un toucher ne
// change plus une note ; il ouvre un menu. Une case vide s'inscrit au choix ; remplacer ou retirer un résultat qui
// existe se confirme. Au trimestre clos, sans « Permission d'écriture », les cases ne répondent plus.
// Tout est fictif. Écrit et éprouvé sous Chromium (nuage) ; le verdict WebKit se prend sur le Mac.

// CAPTURES=<dossier> : dépose le menu et la question de confirmation (1180 × 820).
const CAPTURES = process.env.CAPTURES || '';
const T = 'atc';

function amorcer({ T, clos }) {
    // security-ok: fixtures littérales du banc, aucune source externe. Noms fictifs.
    const coursId = 'cours-tc';
    const niveaux = [
        { code: 'I', nom: 'Incomplet', min: 0, max: 64.99, valeurCalcul: 40, couleur: 'var(--niveau-attention-critique)' },
        { code: 'D', nom: 'Développement', min: 65, max: 74.99, valeurCalcul: 65, couleur: 'var(--niveau-attention-modere)' },
        { code: 'M', nom: 'Maîtrise', min: 75, max: 84.99, valeurCalcul: 75, couleur: 'var(--niveau-attention-minimal)' },
        { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 100, couleur: 'var(--niveau-attention-nul)' }
    ];
    const pratique = { id: 'std-tc', nom: 'Standards fictifs', type: 'standards',
        configuration: { type: 'standards', echelleId: 'E_TC', notesFinales: false,
            portfolio: { actif: true, utiliser: true, methodeSelection: 'recents', nombreARetenir: 3, minimumCompletion: 1 } } };
    const eleves = [['Albatros', 'Ada'], ['Baobab', 'Boréal']];
    const productions = [['P1', 'Production 1', '2031-09-11'], ['P2', 'Production 2', '2031-09-25']];
    window.db.setSync('backupNePlusRappeler', 'true');
    window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre fictif clos', annee: 2031, session: 'A', actif: true, archive: clos, dateFin: '2031-12-20' }]);
    window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Cours fictif' }]);
    window.db.setSync(T + '_groupesCours', [{ id: 'GC_TC', trimestreId: T, coursId, groupeNum: '01', pratiqueId: pratique.id, actif: true }]);
    window.db.setSync(T + '_groupeEtudiants', eleves.map(([nom, prenom], i) => ({ da: '99900' + (20 + i), nom, prenom, groupe: '01', coursId, groupeCoursId: 'GC_TC' })));   // security-ok: fixture fictive du banc
    window.db.setSync(T + '_pratiquesConfigurables', [pratique]);   // security-ok: fixture fictive du banc
    window.db.setSync(T + '_echellesTemplates', [{ id: 'E_TC', nom: 'IDME fictive', niveaux }]);   // security-ok: fixture fictive du banc
    window.db.setSync(T + '_productions', productions.map(([id, titre, date], i) => ({ id, titre, type: 'artefact-portfolio', numero: i + 1, dateEcheance: date, ponderation: 10, coursId, groupeCoursId: 'GC_TC' })));   // security-ok: fixture fictive du banc
    window.db.setSync(T + '_evaluationsSauvegardees', [{ id: 'ES1', etudiantDA: '9990020', productionId: 'P1', sansGrille: true, echelleId: 'E_TC', noteFinale: 65, niveauFinal: 'D',
        verrouillee: true, statutRemise: 'evalue', statutIntegrite: 'recevable', criteres: [], dateEvaluation: '2031-09-12T12:00:00.000Z', coursId, groupeCoursId: 'GC_TC' }]);   // security-ok: fixture fictive du banc
    window.db.setSync('trimestreActif', T);
    window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: 'GC_TC' });   // security-ok: fixture fictive du banc
    window.db.setSync('groupeCoursActif', { id: 'GC_TC', trimestreId: T });
}

async function monter(page, { clos }) {
    page.setDefaultTimeout(15000);
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(amorcer, { T, clos });
    await page.evaluate(() => (window.db.flush ? window.db.flush() : null));
    await page.reload();   // c'est le démarrage qui met un trimestre clos en lecture seule
    await attendreApplication(page);
    await page.addStyleTag({ content: '#overlay-backup-reminder { display: none !important; }' });
    if (clos) await expect(page.locator('body')).toHaveClass(/mode-archive/);
    await page.evaluate(() => { window.afficherSection('evaluations'); window.afficherSousSection('evaluations-liste'); });
    await page.locator('#sous-navigation [data-sous-onglet="evaluations-tableau"]').click();
    await expect(page.locator('#tableau-notation-hote .tn-tableau')).toBeVisible();
}

const kase = (page, rangee, colonne) => page.locator(`#tableau-notation-hote tbody tr:nth-child(${rangee}) td.tn-cellule:nth-of-type(${colonne}) .tn-case`);
const panneau = (page) => page.locator('#tableau-notation-hote .tn-panneau');
const geste = (page, nom) => panneau(page).locator(`[data-tn-geste="${nom}"]`);
const niveau = (page, code) => panneau(page).locator(`[data-tn-geste="niveau"][data-valeur="${code}"]`);
const stock = (page) => page.evaluate((T) => JSON.stringify(window.db.getSync(T + '_evaluationsSauvegardees', [])), T);
const copie = (page, da, pid) => page.evaluate(([T, da, pid]) => window.db.getSync(T + '_evaluationsSauvegardees', []).find((e) => e.etudiantDA === da && e.productionId === pid) || null, [T, da, pid]);

test.describe('Tableau de notation · le menu au toucher (28 déc. 2026)', () => {
    test('une case vide : le toucher ouvre le menu et n\'écrit rien ; le choix inscrit, sans confirmation ; « Fermer » ne fait rien', async ({ page }) => {
        await monter(page, { clos: false });
        const avant = await stock(page);
        await kase(page, 2, 1).click({ delay: 100 });
        await expect(panneau(page).locator('.tn-panneau-titre')).toHaveText('Boréal Baobab, Production 1');
        await expect(panneau(page).locator('[data-tn-geste]')).toHaveText(['I Incomplet', 'D Développement', 'M Maîtrise', 'E Étendu', 'Fermer']);
        await expect(panneau(page).locator('[aria-pressed="true"]'), 'une case vide ne marque aucun niveau').toHaveCount(0);
        expect(await stock(page), 'le toucher seul n\'écrit rien').toBe(avant);
        // Le menu est à l'écran, entier, au bas de la fenêtre (et non au bas de la carte, hors de vue).
        const boite = await panneau(page).boundingBox();
        expect(boite.y, 'le haut du menu est dans la fenêtre').toBeGreaterThan(0);
        expect(boite.y + boite.height, 'le bas du menu est dans la fenêtre').toBeLessThanOrEqual(820);
        await geste(page, 'fermer').click();
        await expect(panneau(page)).toHaveCount(0);
        expect(await stock(page)).toBe(avant);
        await kase(page, 2, 1).click({ delay: 100 });
        await niveau(page, 'M').click();
        await expect(panneau(page)).toHaveCount(0);
        await expect(kase(page, 2, 1)).toHaveText('M');
        expect(await copie(page, '9990021', 'P1')).toMatchObject({ sansGrille: true, niveauFinal: 'M', noteFinale: 75 });
    });

    test('une case qui porte un résultat : le remplacer se confirme ; « Ne rien changer » et le même niveau ne changent rien', async ({ page }) => {
        await monter(page, { clos: false });
        const avant = await stock(page);
        await kase(page, 1, 1).click({ delay: 100 });
        await expect(niveau(page, 'D'), 'le niveau que la case porte est marqué').toHaveAttribute('aria-pressed', 'true');
        await expect(geste(page, 'vider')).toHaveText('Retirer ce résultat');
        if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, 'menu-1-niveaux.png') });
        // Le même niveau : le menu se ferme, rien n'est écrit.
        await niveau(page, 'D').click();
        await expect(panneau(page)).toHaveCount(0);
        expect(await stock(page)).toBe(avant);
        // Un autre niveau : la question, et rien n'est écrit tant qu'on n'a pas confirmé.
        await kase(page, 1, 1).click({ delay: 100 });
        await niveau(page, 'E').click();
        await expect(panneau(page).locator('.tn-panneau-resultats')).toHaveText('Remplacer « Développement » par « Étendu » ?');
        await expect(panneau(page).locator('[data-tn-geste]')).toHaveText(['Remplacer', 'Ne rien changer']);
        if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, 'menu-2-confirmation.png') });
        expect(await stock(page)).toBe(avant);
        await geste(page, 'fermer').click();
        await expect(panneau(page)).toHaveCount(0);
        await expect(kase(page, 1, 1)).toHaveText('D');
        expect(await stock(page)).toBe(avant);
        // Confirmé : le résultat change, et « Annuler » le rend.
        await kase(page, 1, 1).click({ delay: 100 });
        await niveau(page, 'E').click();
        await geste(page, 'confirmer').click();
        await expect(kase(page, 1, 1)).toHaveText('E');
        expect(await copie(page, '9990020', 'P1')).toMatchObject({ niveauFinal: 'E', noteFinale: 100 });
        await page.locator('#tableau-notation-hote #tn-annuler').click();
        await expect(kase(page, 1, 1)).toHaveText('D');
        expect(await stock(page)).toBe(avant);
    });

    test('après un geste du menu, le reçu dit ce qui est écrit et porte « Annuler », au bas de l\'écran ; il part au geste suivant', async ({ page }) => {
        await monter(page, { clos: false });
        const avant = await stock(page);
        const recu = page.locator('#tableau-notation-hote .tn-recu');
        await expect(recu, 'aucun reçu avant un geste').toHaveCount(0);
        // Une case vide inscrite : le reçu la nomme, et « Annuler » la rend vide.
        await kase(page, 2, 1).click({ delay: 100 });
        await niveau(page, 'M').click();
        await expect(recu.locator('.tn-panneau-titre')).toHaveText('Boréal Baobab, Production 1');
        await expect(recu.locator('.tn-panneau-resultats')).toHaveText('Résultat inscrit : « Maîtrise ».');
        await expect(recu.locator('[data-tn-geste]')).toHaveText(['Annuler', 'Fermer']);
        const boite = await recu.boundingBox();
        expect(boite.y, 'le reçu est dans la fenêtre').toBeGreaterThan(0);
        expect(boite.y + boite.height, 'le reçu est dans la fenêtre').toBeLessThanOrEqual(820);
        if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, 'menu-3-recu-annuler.png') });
        await recu.locator('[data-tn-geste="annuler"]').click({ delay: 100 });
        await expect(kase(page, 2, 1)).toHaveText('+');
        await expect(recu).toHaveCount(0);
        expect(await stock(page)).toBe(avant);
        // Un résultat remplacé : le reçu dit les deux, et « Annuler » rend le premier.
        await kase(page, 1, 1).click({ delay: 100 });
        await niveau(page, 'E').click();
        await geste(page, 'confirmer').click();
        await expect(recu.locator('.tn-panneau-resultats')).toHaveText('« Développement » remplacé par « Étendu ».');
        await recu.locator('[data-tn-geste="annuler"]').click({ delay: 100 });
        await expect(kase(page, 1, 1)).toHaveText('D');
        expect(await stock(page)).toBe(avant);
        // Un résultat retiré : « Fermer » range le reçu sans rien défaire ; le bouton du bandeau annule encore.
        await kase(page, 1, 1).click({ delay: 100 });
        await geste(page, 'vider').click();
        await geste(page, 'confirmer').click();
        await expect(recu.locator('.tn-panneau-resultats')).toHaveText('Résultat « Développement » retiré.');
        await recu.locator('[data-tn-geste="fermerRecu"]').click();
        await expect(recu).toHaveCount(0);
        await expect(kase(page, 1, 1)).toHaveText('+');
        await page.locator('#tableau-notation-hote #tn-annuler').click();
        await expect(kase(page, 1, 1)).toHaveText('D');
        expect(await stock(page)).toBe(avant);
        // Le reçu part dès qu'on touche une autre case.
        await kase(page, 2, 2).click({ delay: 100 });
        await niveau(page, 'I').click();
        await expect(recu).toHaveCount(1);
        await kase(page, 2, 1).click({ delay: 100 });
        await expect(recu).toHaveCount(0);
        await expect(panneau(page)).toHaveCount(1);
    });

    test('retirer un résultat se confirme aussi', async ({ page }) => {
        await monter(page, { clos: false });
        const avant = await stock(page);
        await kase(page, 1, 1).click({ delay: 100 });
        await geste(page, 'vider').click();
        await expect(panneau(page).locator('.tn-panneau-resultats')).toHaveText('Retirer le résultat « Développement » ?');
        await expect(panneau(page).locator('[data-tn-geste]')).toHaveText(['Retirer', 'Ne rien changer']);
        expect(await stock(page)).toBe(avant);
        await geste(page, 'confirmer').click();
        await expect(kase(page, 1, 1)).toHaveText('+');
        expect(await copie(page, '9990020', 'P1')).toBeNull();
    });
});

test.describe('Tableau de notation · trimestre clos (28 déc. 2026)', () => {
    test('sans « Permission d\'écriture », une case touchée ne répond pas : ni menu, ni « Non enregistré », ni écriture ; le clavier non plus', async ({ page }) => {
        await monter(page, { clos: true });
        const avant = await stock(page);
        const cases = page.locator('#tableau-notation-hote .tn-case');
        const textes = await cases.allTextContents();
        for (let i = 0; i < await cases.count(); i++) await cases.nth(i).click({ delay: 100 });
        await kase(page, 2, 2).focus();
        await page.keyboard.press('e');
        await page.keyboard.press('Backspace');
        await expect(panneau(page)).toHaveCount(0);
        expect(await cases.allTextContents()).toEqual(textes);
        expect(await stock(page)).toBe(avant);
        expect(await page.evaluate(() => !!window.temoinEnregistrement.echecSur && document.querySelectorAll('.temoin-enregistrement-echec-texte').length ? Array.from(document.querySelectorAll('.temoin-enregistrement-echec')).filter((n) => n.offsetParent !== null).length : 0), 'aucun « Non enregistré » pour un geste qui n\'a rien changé').toBe(0);
    });

    test('avec « Permission d\'écriture », le menu revient et le choix s\'inscrit', async ({ page }) => {
        await monter(page, { clos: true });
        await page.locator('#checkbox-ecriture-temp').check();
        await expect(page.locator('body')).toHaveClass(/mode-ecriture-temp/);
        await kase(page, 2, 1).click({ delay: 100 });
        await niveau(page, 'M').click();
        await expect(kase(page, 2, 1)).toHaveText('M');
        expect(await copie(page, '9990021', 'P1')).toMatchObject({ niveauFinal: 'M' });
    });
});
