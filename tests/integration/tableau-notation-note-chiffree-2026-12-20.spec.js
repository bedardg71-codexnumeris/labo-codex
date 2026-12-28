import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { choisirAuMenu } from './harness/menu-du-tableau.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// TABLEAU DE NOTATION, « AFFICHER : NIVEAU | NOTE CHIFFRÉE » (20 déc. 2026).
// Grégoire recopie dans Léa la note chiffrée de chaque production ; le tableau n'en montrait que le niveau. La bascule
// change ce que les cases MONTRENT (la note que la copie porte, au dixième), rien de ce qu'elles valent : ce banc suit
// le geste à l'écran, vérifie que les données ne bougent pas, que le choix survit au rechargement, et que la saisie au
// toucher marche dans les deux affichages. Noms fictifs. Écrit et éprouvé sous Chromium (session cloud) ; le verdict
// WebKit se prend sur le Mac.

const T = 'anc';
const CLE = 'laboCodex.tableauNotationAffichage';
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];

function amorcer({ T, evaluations, nombre }) {
    // security-ok: fixtures littérales du banc, aucune source externe.
    const coursId = 'cours-nc';
    const niveaux = [
        { code: 'I', nom: 'Incomplet', min: 0, max: 64.99, valeurCalcul: 40, couleur: 'var(--niveau-attention-critique)' },
        { code: 'D', nom: 'Développement', min: 65, max: 74.99, valeurCalcul: 65, couleur: 'var(--niveau-attention-modere)' },
        { code: 'M', nom: 'Maîtrise', min: 75, max: 84.99, valeurCalcul: 75, couleur: 'var(--niveau-attention-minimal)' },
        { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 100, couleur: 'var(--niveau-attention-nul)' }
    ];
    const pratique = { id: 'std-nc', nom: 'Standards fictifs', type: 'standards',
        configuration: { type: 'standards', echelleId: 'E_NC', notesFinales: false,
            portfolio: { actif: true, utiliser: true, methodeSelection: 'recents', nombreARetenir: 3, minimumCompletion: 1 } } };
    const eleves = [['Albatros', 'Ada'], ['Baobab', 'Boréal'], ['Cormoran', 'Chloé']];
    for (let i = eleves.length; i < (nombre || 3); i++) eleves.push(['Fictif ' + String(i + 1).padStart(2, '0'), 'Élève']);
    const productions = [['P1', 'Production 1', '2026-09-11'], ['P2', 'Production 2', '2026-09-25'], ['P3', 'Production 3', '2026-10-09']];
    window.db.setSync('backupNePlusRappeler', 'true');   // le rappel du codex ne couvre pas le banc
    window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre fictif', annee: 2026, session: 'A', actif: true }]);
    window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Cours fictif' }]);
    window.db.setSync(T + '_groupesCours', [{ id: 'GC_NC', trimestreId: T, coursId, groupeNum: '01', pratiqueId: pratique.id, actif: true }]);
    window.db.setSync(T + '_groupeEtudiants', eleves.map(([nom, prenom], i) => ({ da: '99800' + (10 + i), nom, prenom, groupe: '01', coursId, groupeCoursId: 'GC_NC' })));   // security-ok: fixture fictive du banc
    window.db.setSync(T + '_pratiquesConfigurables', [pratique]);   // security-ok: fixture fictive du banc
    window.db.setSync(T + '_echellesTemplates', [{ id: 'E_NC', nom: 'IDME fictive', niveaux }]);   // security-ok: fixture fictive du banc
    window.db.setSync(T + '_grillesTemplates', [{ id: 'G_NC', nom: 'Grille fictive', type: 'holistique', criteres: [{ id: 'c', nom: 'Critère', ponderation: 100, type: 'holistique' }] }]);   // security-ok: fixture fictive du banc
    window.db.setSync(T + '_productions', productions.map(([id, titre, date], i) => ({ id, titre, type: 'artefact-portfolio', numero: i + 1, dateEcheance: date, ponderation: 10, coursId, groupeCoursId: 'GC_NC' })));   // security-ok: fixture fictive du banc
    window.db.setSync(T + '_evaluationsSauvegardees', evaluations);
    window.trimestreActif = T;
    window.db.setSync('trimestreActif', T);
    window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: 'GC_NC' });   // security-ok: fixture fictive du banc
    window.db.setSync('groupeCoursActif', { id: 'GC_NC', trimestreId: T });
    ['overlay-backup-reminder'].forEach((id) => { const n = document.getElementById(id); if (n) n.remove(); });
}

// Deux copies évaluées AVEC une grille, au même niveau D, deux notes différentes (le cas de la capture de Grégoire).
const copie = (id, da, productionId, noteFinale, niveauFinal) => ({ id, etudiantDA: da, productionId, grilleId: 'G_NC', grilleNom: 'Grille fictive', echelleId: 'E_NC', noteFinale, niveauFinal,
    verrouillee: true, statutRemise: 'evalue', statutIntegrite: 'recevable', criteres: [{ critereId: 'c', critereNom: 'Critère', niveauSelectionne: niveauFinal, ponderation: 100 }],
    dateEvaluation: '2026-09-26T12:00:00.000Z', coursId: 'cours-nc', groupeCoursId: 'GC_NC' });
const COPIES = [copie('NC1', '9980010', 'P1', 72.41379310344827, 'D'), copie('NC2', '9980011', 'P1', 70.6, 'D'), copie('NC3', '9980011', 'P2', 83.75, 'M')];

async function monter(page, evaluations = COPIES, nombre = 3) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    page.on('dialog', (d) => { erreurs.push(`dialogue: ${d.message()}`); d.dismiss().catch(() => {}); });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(amorcer, { T, evaluations, nombre });
    await page.evaluate(() => { window.afficherSection('evaluations'); window.afficherSousSection('evaluations-liste'); });
    await page.locator('#sous-navigation [data-sous-onglet="evaluations-tableau"]').click();
    await expect(page.locator('#tableau-notation-hote .tn-tableau')).toBeVisible();
    return erreurs;
}

const kase = (page, rangee, colonne) => page.locator(`#tableau-notation-hote tbody tr:nth-child(${rangee}) td.tn-cellule:nth-of-type(${colonne}) .tn-case`);
const choix = (page, mode) => page.locator(`#tableau-notation-hote .tn-affichage-choix[data-param="${mode}"]`);
const copies = (page) => page.evaluate((T) => JSON.stringify(window.db.getSync(T + '_evaluationsSauvegardees', [])), T);

test.describe('Tableau de notation · « Afficher : Niveau | Note chiffrée »', () => {
    test('la bascule montre la note que chaque copie porte, au dixième ; rien ne s\'écrit dans les données ; le choix survit au rechargement', async ({ page }) => {
        const erreurs = await monter(page);
        await expect(page.locator('#tableau-notation-hote .tn-affichage')).toHaveText('Afficher :NiveauNote chiffrée');
        await expect(choix(page, 'niveau')).toHaveAttribute('aria-pressed', 'true');
        await expect(kase(page, 1, 1)).toHaveText('D');
        await expect(kase(page, 2, 1)).toHaveText('D');
        const avant = await copies(page);
        const noteAvant = await page.locator('#tableau-notation-hote tbody tr:nth-child(2) .tn-note-valeur').textContent();

        await choix(page, 'chiffree').click();
        await expect(choix(page, 'chiffree')).toHaveAttribute('aria-pressed', 'true');
        await expect(choix(page, 'chiffree'), 'le bouton choisi garde le focus').toBeFocused();
        await expect(kase(page, 1, 1)).toHaveText('72,4');   // deux « D », deux notes : celle de la grille, pas la valeur du niveau (65)
        await expect(kase(page, 2, 1)).toHaveText('70,6');
        await expect(kase(page, 2, 2)).toHaveText('83,8');   // 83,75 : au dixième, demi vers le haut (#1076)
        await expect(kase(page, 1, 2), 'une case vide reste à saisir').toHaveText('+');
        await expect(kase(page, 1, 1)).toHaveAttribute('aria-label', /Développement, 72,4 sur 100/);
        // La couleur du niveau reste celle de la case.
        expect(await kase(page, 1, 1).getAttribute('style')).toContain('--tn-couleur: var(--niveau-attention-modere)');
        // Rien n'a bougé : ni les copies, ni la note du cours.
        expect(await copies(page)).toBe(avant);
        await expect(page.locator('#tableau-notation-hote tbody tr:nth-child(2) .tn-note-valeur')).toHaveText(noteAvant);
        expect(await page.evaluate((cle) => window.localStorage.getItem(cle), CLE)).toBe('chiffree');

        // Le choix est celui de l'appareil : la page rechargée le reprend.
        await page.reload();
        await attendreApplication(page);
        await page.evaluate(() => { window.afficherSection('evaluations'); window.afficherSousSection('evaluations-tableau'); });
        await expect(choix(page, 'chiffree')).toHaveAttribute('aria-pressed', 'true');
        await expect(kase(page, 1, 1)).toHaveText('72,4');

        await choix(page, 'niveau').click();
        await expect(kase(page, 1, 1)).toHaveText('D');
        expect(await page.evaluate((cle) => window.localStorage.getItem(cle), CLE)).toBe('niveau');
        expect(erreurs).toEqual([]);
    });

    // ↻ 28 déc. 2026 : le niveau se choisit au menu de la case (le toucher ne passe plus au niveau suivant).
    test('en note chiffrée, le menu d\'une case saisit encore un niveau : la case montre sa valeur', async ({ page }) => {
        const erreurs = await monter(page);
        await choix(page, 'chiffree').click();
        await choisirAuMenu(page, kase(page, 3, 3), 'I');
        await expect(kase(page, 3, 3)).toHaveText('40');
        await choisirAuMenu(page, kase(page, 3, 3), 'D');   // remplacer I par D : confirmé
        await expect(kase(page, 3, 3)).toHaveText('65');
        const ecrite = await page.evaluate((T) => window.db.getSync(T + '_evaluationsSauvegardees', []).find((e) => e.etudiantDA === '9980012' && e.productionId === 'P3'), T);
        expect(ecrite).toMatchObject({ sansGrille: true, niveauFinal: 'D', noteFinale: 65 });
        await choix(page, 'niveau').click();
        await expect(kase(page, 3, 3)).toHaveText('D');
        expect(erreurs).toEqual([]);
    });

    // Grégoire, 20 déc. 2026 (PR 176) : « ce serait pratique que le haut des colonnes colle […] quand je descends dans la
    // liste », et le nom de l'élève toujours en vue, « pour éviter les erreurs d'attribution au transfert manuel ».
    test('avec un long groupe, l\'en-tête des colonnes reste au haut du cadre quand la liste descend, et le nom reste à gauche', async ({ page }) => {
        await page.setViewportSize({ width: 1180, height: 700 });
        const erreurs = await monter(page, COPIES, 30);
        const zone = page.locator('#tableau-notation-hote .tn-defilement');
        const mesure = () => zone.evaluate((z) => {
            const r = z.getBoundingClientRect();
            const th = z.querySelector('thead th:nth-child(2)').getBoundingClientRect();
            const coin = z.querySelector('thead .tn-col-eleve').getBoundingClientRect();
            const rangees = Array.from(z.querySelectorAll('tbody tr'));
            const visible = rangees.find((tr) => tr.getBoundingClientRect().top >= th.bottom - 1);
            const nom = visible.querySelector('.tn-eleve').getBoundingClientRect();
            return { defile: z.scrollHeight > z.clientHeight + 1, hautEntete: Math.round(th.top - r.top), hautCoin: Math.round(coin.top - r.top),
                gaucheNom: Math.round(nom.left - r.left), scrollTop: z.scrollTop, bas: Math.round(r.bottom), fenetre: window.innerHeight,
                premier: visible.querySelector('.tn-eleve').textContent.trim() };
        });
        const depart = await mesure();
        expect(depart.defile, 'trente personnes : le cadre défile lui-même').toBe(true);
        expect(depart.bas, 'le cadre tient dans l\'écran').toBeLessThanOrEqual(depart.fenetre + 700);
        await zone.evaluate((z) => { z.scrollTop = 600; z.scrollLeft = 0; });
        const apres = await mesure();
        expect(apres.scrollTop).toBeGreaterThan(300);
        expect(Math.abs(apres.hautEntete), 'l\'en-tête d\'une production tient au haut du cadre').toBeLessThanOrEqual(2);
        expect(Math.abs(apres.hautCoin)).toBeLessThanOrEqual(2);
        expect(apres.gaucheNom, 'le nom tient au bord gauche').toBeLessThanOrEqual(2);
        expect(apres.premier).not.toBe(depart.premier);   // la liste a bien descendu sous l'en-tête
        await expect(page.locator('#tableau-notation-hote thead th:nth-child(2)')).toContainText('Production 1');
        // Le clavier : la case qui reçoit le focus ne se glisse pas sous l'en-tête collé.
        await zone.evaluate((z) => { z.scrollTop = z.scrollHeight; });
        await kase(page, 30, 1).focus();
        for (let i = 0; i < 25; i++) await page.keyboard.press('ArrowUp');
        const sous = await zone.evaluate((z) => {
            const th = z.querySelector('thead th:nth-child(2)').getBoundingClientRect();
            const actif = document.activeElement.getBoundingClientRect();
            return { entete: th.bottom, haut: actif.top, rangee: document.activeElement.closest('tr').sectionRowIndex };
        });
        expect(sous.rangee).toBe(4);
        expect(sous.haut, 'la case active est sous l\'en-tête, entière').toBeGreaterThanOrEqual(sous.entete - 1);
        expect(erreurs).toEqual([]);
    });
});
