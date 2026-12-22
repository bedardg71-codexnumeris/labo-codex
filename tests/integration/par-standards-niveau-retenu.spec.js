import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { explorerSeul } from './harness/entree-demo-de-banc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// 30 nov. 2026 — « PAR STANDARDS » : LE NIVEAU RETENU DEVIENT UN CHOIX (rapport :
// `plans de travail/RAPPORT-2026-11-30-par-standards-niveau-retenu.md`). L'unitaire
// (par-standards-niveau-retenu-2026-11-30) juge la règle et ses lecteurs ; ici, l'écran réel : la question dans la fiche,
// la confirmation et son compte, « Garder la règle actuelle » qui n'écrit rien, « Changer la règle » qui écrit, le
// tableau des cibles qui suit ; un champ voisin enregistré n'écrit pas le réglage ; sans note qui change, pas de question.
// Noms fictifs. Écrit et joué sous Chromium (session cloud) ; le verdict WebKit se prend sur le Mac.

const T = 'a2026';
const GC = 'GC_CIBNR';
const ZOE = '2100001';
const YAN = '2100002';

const CINQ = [['0', 'Données insuffisantes', 0], ['1', 'En apprentissage', 25], ['2', 'Ça y est presque', 50], ['3', 'Acquis', 75], ['4', 'Avancé', 100]]
    .map(([code, nom, v], i) => ({ code, nom, valeurCalcul: v, min: i * 20, max: i * 20 + 19 }));

/** Zoé : 4 puis 2 (Analyser), 3 (Structurer), 3 (Dissertation) — sa note change avec la règle. Yan : 3, puis 4 (Analyser), sans plus. */
const I = (id, da, cibleId, niveau, date) => ({ id, type: 'inscription', da, ensembleId: 'ENSC_NR', cibleId, niveau, echelleId: 'ECH_NR', date,
    horodatage: date + 'T12:00:00.000Z', productionId: null, noteBreve: '', criteres: [] });
const AVEC_ZOE = () => [I('a1', ZOE, 'cible_a', '4', '2026-10-01'), I('a2', ZOE, 'cible_a', '2', '2026-11-10'), I('a3', ZOE, 'cible_b', '3', '2026-10-05'),
    I('a4', ZOE, 'cible_c', '3', '2026-11-01'), I('b1', YAN, 'cible_a', '3', '2026-10-01'), I('b2', YAN, 'cible_a', '4', '2026-11-01')];
const SANS_CHANGEMENT = () => [I('b1', YAN, 'cible_a', '3', '2026-10-01'), I('b2', YAN, 'cible_a', '4', '2026-11-01')];

async function installer(page, inscriptions) {
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && window.TableauCibles && window.NoteCibles, null, { timeout: 20000 });
    await page.evaluate(({ T, GC, ZOE, YAN, niveaux, inscriptions }) => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        const coursId = 'cours-nr';
        window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre fictif', annee: 2026, session: 'A', actif: true }]);
        window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Cours fictif' }]);
        window.db.setSync(T + '_groupesCours', [{ id: GC, trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'cib-nr', actif: true }]);
        window.db.setSync(T + '_groupeEtudiants', [
            { da: ZOE, nom: 'Fictive', prenom: 'Zoé', groupe: '01', coursId, groupeCoursId: GC },
            { da: YAN, nom: 'Inventé', prenom: 'Yan', groupe: '01', coursId, groupeCoursId: GC }]);
        window.db.setSync(T + '_echellesTemplates', [{ id: 'ECH_NR', nom: 'Échelle fictive', niveaux }]);
        window.db.setSync(T + '_ensemblesCibles', [{ id: 'ENSC_NR', coursId, cibles: [
            { id: 'cible_a', etiquette: 'Analyser', enonce: 'Analyser un texte.', poids: 1, terminale: false, criteres: [] },
            { id: 'cible_b', etiquette: 'Structurer', enonce: 'Organiser un propos.', poids: 1, terminale: false, criteres: [] },
            { id: 'cible_c', etiquette: 'Dissertation', enonce: 'Rédiger une dissertation.', poids: 2, terminale: true, criteres: [] }] }]);
        window.db.setSync(T + '_pratiquesConfigurables', [{ id: 'cib-nr', nom: 'Par standards fictive', type: 'cibles', calcul_note: { methode: 'niveaux_par_cible' },
            dansBibliotheque: true, configuration: { type: 'cibles', ensembleCiblesId: 'ENSC_NR', echelleId: 'ECH_NR', niveauSansDonnee: '0' } }]);
        window.db.setSync(T + '_productions', []);
        window.db.setSync(T + '_evaluationsSauvegardees', []);
        window.db.setSync(T + '_inscriptionsCibles', inscriptions);
        window.trimestreActif = T;
        window.db.setSync('trimestreActif', T);
        window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: GC });
        window.db.setSync('groupeCoursActif', { id: GC, trimestreId: T });
    }, { T, GC, ZOE, YAN, niveaux: CINQ, inscriptions });
}

const configuration = (page) => page.evaluate(async ({ T }) => { await window.db.flush(); return window.db.getSync(T + '_pratiquesConfigurables')[0].configuration; }, { T });
const rangee = (page, nom) => page.locator('.tc-tableau tbody tr', { has: page.locator('.tn-eleve', { hasText: nom }) });
const fenetre = (page) => page.locator('#overlay-ui-dialogue');

test('la fiche : la question, « Garder la règle actuelle » n\'écrit rien, « Changer la règle » écrit, et le tableau des cibles suit', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await installer(page, AVEC_ZOE());

    // Avant : le tableau retient 4 pour Zoé sur « Analyser » ; note (100 + 75 + 2 × 75) ÷ 4 = 81,25 → 81,3 % (#1076 : au dixième, la demie monte).
    await page.evaluate(() => { window.afficherSection('evaluations'); window.afficherSousSection('evaluations-liste'); window.TableauNotation.afficher(); });
    await expect(rangee(page, 'Zoé Fictive').locator('.tc-case[data-cible="cible_a"] .tc-case-niveau')).toHaveText('4');
    await expect(rangee(page, 'Zoé Fictive').locator('.tc-note-valeur')).toHaveText('81,3 %');

    // La fiche : la question et ses deux réponses, mots pour mots ; « le meilleur » coché ; rien d'écrit.
    await page.evaluate(() => window.ouvrirReglagesPratique('cib-nr'));
    const regle = page.locator('#mat-cibles-regle-retenu');
    await expect(regle.locator('legend')).toHaveText('Quels résultats comptent dans la note ?');
    await expect(regle.locator('.cibles-reglages-choix')).toHaveText([
        /^\s*Le meilleur niveau de chaque cible\s*Pour chaque cible, la note retient le niveau le plus élevé que l’étudiant·e a démontré\. Un niveau plus bas inscrit ensuite ne change pas la note\.\s*$/,
        /^\s*Le niveau le plus récent de chaque cible\s*Pour chaque cible, la note retient le dernier niveau que tu as inscrit\. Un niveau plus bas inscrit ensuite fait baisser la note\.\s*$/]);
    await expect(page.locator('#mat-cibles-niveau-retenu-meilleur')).toBeChecked();
    expect('niveauRetenu' in await configuration(page)).toBe(false);

    // « Le plus récent » : la question et son compte (Zoé seule change ; Yan monte, il garde sa note).
    await page.locator('#mat-cibles-niveau-retenu-recent').check();
    await expect(fenetre(page).locator('.modal-titre')).toHaveText('Changer la règle change des notes');
    await expect(fenetre(page).locator('.modal-section p')).toHaveText('Avec la règle « Le niveau le plus récent de chaque cible », la note de 1\u00a0étudiant·e change. '
        + 'Aucun niveau inscrit n’est effacé : tu peux revenir à la règle précédente.');
    await expect(fenetre(page).locator('.modal-actions button')).toHaveText(['Garder la règle actuelle', 'Changer la règle']);

    // « Garder la règle actuelle » : rien n'est écrit, « le meilleur » est recoché.
    await fenetre(page).getByRole('button', { name: 'Garder la règle actuelle' }).click();
    await expect(fenetre(page)).toHaveCount(0);
    await expect(page.locator('#mat-cibles-niveau-retenu-meilleur')).toBeChecked();
    expect('niveauRetenu' in await configuration(page)).toBe(false);

    // « Changer la règle » : écrit.
    await page.locator('#mat-cibles-niveau-retenu-recent').check();
    await fenetre(page).getByRole('button', { name: 'Changer la règle' }).click();
    await expect.poll(async () => (await configuration(page)).niveauRetenu).toBe('recent');
    await expect(page.locator('#mat-cibles-niveau-retenu-recent')).toBeChecked();

    // Le tableau suit : 2 pour Zoé ; (50 + 75 + 150) ÷ 4 = 68,75 → 69 % ; la légende dit la règle ; l'historique, le niveau plus élevé.
    await page.evaluate(() => { window.afficherSection('evaluations'); window.afficherSousSection('evaluations-liste'); window.TableauNotation.afficher(); });
    await expect(rangee(page, 'Zoé Fictive').locator('.tc-case[data-cible="cible_a"] .tc-case-niveau')).toHaveText('2');
    await expect(rangee(page, 'Zoé Fictive').locator('.tc-note-valeur')).toHaveText('68,8 %');
    await expect(page.locator('.tc-legende').first()).toHaveText('Une case montre le niveau retenu : le dernier niveau inscrit. Le petit nombre dit combien d’inscriptions elle porte.');
    await rangee(page, 'Zoé Fictive').locator('.tc-case[data-cible="cible_a"]').click();
    await expect(page.locator('.tc-fenetre .tc-retenu-plus-haut')).toHaveText('Un niveau plus élevé, 4 · Avancé (le 1er octobre 2026), a déjà été démontré : le niveau retenu est le plus récent.');
    expect(erreurs).toEqual([]);
});

test('un champ voisin enregistré n\'écrit pas le réglage ; sans note qui change, pas de question', async ({ page }) => {
    await installer(page, SANS_CHANGEMENT());
    await page.evaluate(() => window.ouvrirReglagesPratique('cib-nr'));
    // « Notes finales » enregistre la fiche : le réglage n'est pas écrit (personne n'y a touché).
    await page.locator('#mat-notes-finales').check();
    await expect.poll(async () => (await configuration(page)).notesFinales).toBe(true);
    expect('niveauRetenu' in await configuration(page)).toBe(false);
    // Yan ne fait que monter : sa note est la même sous les deux règles ; aucune question, le réglage s'écrit.
    await page.locator('#mat-cibles-niveau-retenu-recent').check();
    await expect.poll(async () => (await configuration(page)).niveauRetenu).toBe('recent');
    await expect(fenetre(page)).toHaveCount(0);
});

// Le chemin d'essai donné à Grégoire pour l'iPad (rapport, § « Le chemin d'essai »), joué geste par geste comme une
// personne : un espace vide, la vue étendue, « Explorer » (la démo), le groupe 601-998-DM, la vue simple ; un 2 inscrit
// à Panthère Cordiale sur « La lecture stratégique » (4 jusque-là) ; la règle changée, la confirmation et son compte ; le
// tableau qui suit ; le retour à « le meilleur ». Rien hors de la démo.
test('dans la démo, en vue simple : inscrire un niveau plus bas, changer la règle, voir le tableau suivre, revenir', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 30000 });
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-vue-etendue').click();
    await page.locator('[data-action="explorerDonneesDemo"]:visible').first().click();
    await explorerSeul(page);   // ↻ 2 déc. 2026 : la bulle « Tu es dans la démo » remplace la fenêtre d'entrée (30 nov.)
    await page.selectOption('#selectGroupeCoursHeader', 'GC_DEMO_STD');
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-vue-simple').click();
    const onglet = (nom) => page.locator(`.navigation-vue-simple [data-onglet="simple-${nom}"]`).click();
    await onglet('resultats');
    const pantere = page.locator('#simple-resultats-contenu .tc-tableau tbody tr', { has: page.locator('.tn-eleve', { hasText: 'Panthère Cordiale' }) });
    await expect(pantere.locator('.tc-case-niveau').first()).toHaveText('4');
    await expect(pantere.locator('.tc-note-valeur')).toHaveText('95 %');

    // Un 2 aujourd'hui : sous « le meilleur », la case reste à 4, la note à 95 %.
    await pantere.locator('.tc-case').first().click();
    await page.locator('.tc-fenetre label.tc-niveau', { hasText: 'Ça y est presque' }).click();
    await page.locator('.tc-fenetre').getByRole('button', { name: 'Inscrire le niveau' }).click();
    await expect(pantere.locator('.tc-case-compte').first()).toHaveText('2');
    await expect(pantere.locator('.tc-case-niveau').first()).toHaveText('4');
    await expect(pantere.locator('.tc-note-valeur')).toHaveText('95 %');

    // La règle : le bloc, « Régler », « Le niveau le plus récent… », « Enregistrer », la question et son compte.
    await onglet('pratique');
    const bloc = page.locator('#vs-bloc-retenu');
    await expect(bloc.locator('.vs-sous-titre')).toHaveText('Quels résultats comptent dans la note ?');
    await expect(bloc.locator('.vs-valeur')).toHaveText('Le meilleur niveau de chaque cible');
    await bloc.getByRole('button', { name: 'Régler' }).click();
    await bloc.locator('input[value="recent"]').check();
    await bloc.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(fenetre(page).locator('.modal-section p')).toHaveText('Avec la règle « Le niveau le plus récent de chaque cible », la note de 1 étudiant·e change. '
        + 'Aucun niveau inscrit n’est effacé : tu peux revenir à la règle précédente.');
    await fenetre(page).getByRole('button', { name: 'Changer la règle' }).click();
    await expect(page.locator('#simple-pratique-contenu .vs-succes')).toHaveText('Règle enregistrée.');
    await expect(bloc.locator('.vs-valeur')).toHaveText('Le niveau le plus récent de chaque cible');

    // Le tableau suit : 2, et (50 × 25 + 100 × 30 + 75 × 10 + 100 × 25 + 75 × 10) ÷ 100 = 82,5 % (#1076 : au dixième).
    await onglet('resultats');
    await expect(pantere.locator('.tc-case-niveau').first()).toHaveText('2');
    await expect(pantere.locator('.tc-note-valeur')).toHaveText('82,5 %');
    await pantere.locator('.tc-case').first().click();
    await expect(page.locator('.tc-fenetre .tc-retenu-plus-haut')).toHaveText(/^Un niveau plus élevé, 4 · Avancé \(le .+\), a déjà été démontré : le niveau retenu est le plus récent\.$/);
    await page.locator('.tc-fenetre button', { hasText: 'Fermer' }).click();

    // Revenir : la même question, puis 95 %.
    await onglet('pratique');
    await bloc.getByRole('button', { name: 'Régler' }).click();
    await bloc.locator('input[value="meilleur"]').check();
    await bloc.getByRole('button', { name: 'Enregistrer' }).click();
    await fenetre(page).getByRole('button', { name: 'Changer la règle' }).click();
    await onglet('resultats');
    await expect(pantere.locator('.tc-note-valeur')).toHaveText('95 %');
    expect(erreurs).toEqual([]);
});
