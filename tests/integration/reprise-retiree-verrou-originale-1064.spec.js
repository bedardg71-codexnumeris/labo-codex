import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #1064, RESTE DU POINT (2) — L'ORIGINALE OUVERTE POUR CORRECTION PUIS QUITTÉE GARDE SON VERROU (23 déc. 2026).
//
// AVANT : « Modifier l'évaluation » sur une originale remplacée (ou « Déverrouiller » dans le formulaire) écrit
// `verrouillee: false` sur elle. Quittée sans « Verrouiller », elle restait déverrouillée ; la reprise retirée
// ensuite, elle était restaurée en brouillon et ne comptait plus : 95 au lieu de 68 (cumulative). Et tant que la
// reprise attendait d'être réévaluée, la production sortait de la note.
// MAINTENANT : l'originale qui était verrouillée porte `verrouAReprendre` ; elle compte comme avant d'être ouverte,
// le retrait de la reprise lui rend son verrou, « Verrouiller » efface la marque (pratique-registre.js).
// Trois familles (cumulative, standards, spécifications) : toutes lisent le verrou par la règle du registre.
// Noms fictifs.

const T = 't1064';
const DA = 'T106401';   // sept caractères, comme un DA
const PRATIQUES = ['sommative', 'p1064-std', 'p1064-spe'];

async function monter(page, { originaleVerrouillee = true, repriseVerrouillee = true } = {}) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(`pageerror: ${e.message}`));
    page.on('dialog', (d) => { d.accept().catch(() => {}); });   // les confirmations du retrait
    await suivreLesReactions(page);
    await page.goto(indexHtml); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.db !== 'undefined' && window.travauxUI
        && typeof window.modifierEvaluation === 'function' && typeof window.modifierEvaluationRemplacee === 'function'
        && typeof window.retirerJetonReprise === 'function' && typeof window.simulerIndices === 'function');
    await page.evaluate(({ T, DA, originaleVerrouillee, repriseVerrouillee }) => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        const coursId = 'cours-1064';
        const crit = [{ id: 'c1', nom: 'Contenu', ponderation: 60, type: 'holistique' }, { id: 'c2', nom: 'Structure', ponderation: 40, type: 'holistique' }];
        const niveaux = [
            { code: 'I', nom: 'Insuffisant', min: 0, max: 54, valeurCalcul: 40 },
            { code: 'D', nom: 'En développement', min: 55, max: 74, valeurCalcul: 65 },
            { code: 'M', nom: 'Maîtrisé', min: 75, max: 89, valeurCalcul: 80 },
            { code: 'E', nom: 'Étendu', min: 90, max: 100, valeurCalcul: 95 }
        ];
        window.db.setSync('backupNePlusRappeler', 'true');
        window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre témoin', annee: 2026, session: 'A', actif: true }]);
        window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Écriture et littérature' }]);
        window.db.setSync(T + '_groupesCours', [{ id: 'GC1064', trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'sommative', actif: true }]);
        window.db.setSync(T + '_groupeEtudiants', [{ da: DA, nom: 'Fictif', prenom: 'Élève', groupe: '01', coursId, groupeCoursId: 'GC1064' }]);
        window.db.setSync(T + '_productions', [
            { id: 'p1', titre: 'Analyse', type: 'artefact-portfolio', ponderation: 60, grilleId: 'G1064', echelleId: 'E1064', groupeCoursId: 'GC1064' },
            { id: 'p2', titre: 'Exposé', type: 'artefact-portfolio', ponderation: 40, grilleId: 'G1064', echelleId: 'E1064', groupeCoursId: 'GC1064' }
        ]);
        window.db.setSync(T + '_grillesTemplates', [{ id: 'G1064', nom: 'Grille témoin', type: 'holistique', criteres: crit }]);
        window.db.setSync(T + '_echellesTemplates', [{ id: 'E1064', nom: 'IDME', niveaux }]);
        window.db.setSync(T + '_pratiquesConfigurables', [
            {
                id: 'p1064-std', nom: 'Témoin Standards', calcul_note: { methode: 'conversion_niveaux' },
                echelle: { type: 'niveaux', niveaux: [
                    { code: 'I', label: 'Insuffisant', valeur_pourcentage: 50, ordre: 1 }, { code: 'D', label: 'Développement', valeur_pourcentage: 65, ordre: 2 },
                    { code: 'M', label: 'Maîtrisé', valeur_pourcentage: 80, ordre: 3 }, { code: 'E', label: 'Étendu', valeur_pourcentage: 95, ordre: 4 }] },
                configuration: { type: 'standards', notesFinales: true,
                    portfolio: { nombreARetenir: 2, minimumCompletion: 1, methodeSelection: 'meilleurs', reglesConformite: { actif: false } } }
            },
            {
                id: 'p1064-spe', nom: 'Témoin Spécifications', calcul_note: { methode: 'specifications' },
                configuration: { type: 'specifications',
                    typesTravaux: [{ id: 'artefact-portfolio', nom: 'Artefacts', seuilAcceptable: 40 }],
                    tableBundles: [{ noteFixe: 100, requis: { 'artefact-portfolio': 2 } }, { noteFixe: 70, requis: { 'artefact-portfolio': 1 } }, { noteFixe: 40, requis: null }] }
            }
        ]);
        const evaluation = (id, productionId, c1, c2, note, niveau) => ({
            id, etudiantDA: DA, etudiantNom: 'Élève Fictif', productionId, productionNom: productionId === 'p1' ? 'Analyse' : 'Exposé',
            groupeCoursId: 'GC1064', coursId, grilleId: 'G1064', echelleId: 'E1064', statutRemise: 'evalue', statutIntegrite: 'recevable',
            dateEvaluation: '2026-11-05T08:00:00.000Z', noteFinale: note, niveauFinal: niveau,
            criteres: [
                { critereId: 'c1', critereNom: 'Contenu', niveauSelectionne: c1, ponderation: 60 },
                { critereId: 'c2', critereNom: 'Structure', niveauSelectionne: c2, ponderation: 40 }
            ],
            retroactionFinale: 'Rétroaction témoin.', retroactionReecrite: false
        });
        window.db.setSync(T + '_evaluationsSauvegardees', [
            Object.assign(evaluation('EVO', 'p1', 'I', 'D', 50, 'I'), { remplaceeParId: 'EVR', verrouillee: originaleVerrouillee }),
            Object.assign(evaluation('EVR', 'p1', 'M', 'M', 80, 'M'), { repriseDeId: 'EVO', jetonRepriseApplique: true, verrouillee: repriseVerrouillee }),
            Object.assign(evaluation('EV2', 'p2', 'E', 'E', 95, 'E'), { verrouillee: true })
        ]);
        window.db.setSync(T + '_fichiersTravaux', []);
        window.trimestreActif = T;
        window.db.setSync('trimestreActif', T);
        window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: 'GC1064' });
        window.db.setSync('groupeCoursActif', { id: 'GC1064', trimestreId: T });
        // Le codex proposé avant une suppression n'est pas l'objet du banc.
        if (typeof Codex !== 'undefined') Codex.proposerAvantSuppression = async () => true;   // eslint-disable-line no-undef
        const o = document.getElementById('overlay-backup-reminder'); if (o) o.remove();
    }, { T, DA, originaleVerrouillee, repriseVerrouillee });
    return erreurs;
}

/** La note du cours (indice P) dans chacune des trois familles, et l'état en base de l'originale. */
const lire = (page) => page.evaluate(({ T, DA, PRATIQUES }) => {
    const notes = {};
    PRATIQUES.forEach((id) => { const r = window.simulerIndices(DA, id); notes[id] = r ? r.P : null; });
    const liste = window.db.getSync(T + '_evaluationsSauvegardees', []);
    const o = liste.find((e) => e.id === 'EVO');
    return {
        notes,
        originale: o && { verrouillee: o.verrouillee, marque: o.verrouAReprendre === true, remplacee: !!o.remplaceeParId,
            niveaux: o.criteres.map((c) => c.niveauSelectionne).join(','), journal: (o.journal || []).map((j) => j.action) },
        reprise: liste.some((e) => e.id === 'EVR')
    };
}, { T, DA, PRATIQUES });

async function attendreFormulaire(page, id) {
    await page.waitForFunction((id) => window.evaluationEnCours && window.evaluationEnCours.idModification === id, id, { timeout: 15000 });
    await attendreRepos(page, { horizon: 3000 });
    await page.waitForFunction(() => !window._timerAutoSave && !window._modifierEvaluationEnCours, null, { timeout: 10000 });
}

/** « Modifier l'évaluation » sur la ligne « Remplacée » de la Liste. */
async function modifierOriginale(page) {
    await page.evaluate(() => window.modifierEvaluationRemplacee('EVO'));
    await attendreFormulaire(page, 'EVO');
}

/** Quitter le formulaire sans rien toucher : retour à la Liste. */
async function quitter(page) {
    await page.evaluate(() => { window.afficherSection('evaluations'); window.afficherSousSection('evaluations-liste'); });
    await attendreRepos(page, { horizon: 2000 });
}

/** Retirer la reprise : par son jeton, ou par « Supprimer l'évaluation ». */
async function retirerReprise(page, sortie) {
    await page.evaluate((sortie) => (sortie === 'jeton' ? window.retirerJetonReprise('EVR') : window.supprimerEvaluation('EVR')), sortie);
    await page.waitForFunction((T) => !window.db.getSync(T + '_evaluationsSauvegardees', []).some((e) => e.id === 'EVR'), T, { timeout: 10000 });
    await attendreRepos(page, { horizon: 2000 });
}

for (const sortie of ['jeton', 'suppression']) {
    test(`#1064 · originale ouverte par « Modifier l'évaluation », quittée, reprise retirée (${sortie}) : elle est verrouillée et compte, dans les trois familles`, async ({ page }) => {
        test.setTimeout(120000);
        // Le témoin : la reprise retirée sans être passé par « Modifier l'évaluation ».
        await monter(page);
        const depart = await lire(page);
        await retirerReprise(page, sortie);
        const temoin = await lire(page);
        expect(temoin.originale).toMatchObject({ verrouillee: true, remplacee: false });
        expect(temoin.notes.sommative, 'cumulative : 50 × 60 % + 95 × 40 %').toBe(68);
        expect(depart.notes.sommative, 'avec la reprise : 80 × 60 % + 95 × 40 %').toBe(86);

        // Le trajet du défaut.
        const erreurs = await monter(page);
        await modifierOriginale(page);
        await quitter(page);
        const quittee = await lire(page);
        expect(quittee.originale).toMatchObject({ verrouillee: false, marque: true, remplacee: true });
        expect(quittee.notes, 'quittée sans changement : aucune note ne bouge').toEqual(depart.notes);
        await retirerReprise(page, sortie);
        const apres = await lire(page);
        expect(apres.originale, 'son verrou est revenu, la marque est partie').toMatchObject({ verrouillee: true, marque: false, remplacee: false, niveaux: 'I,D' });
        expect(apres.notes, 'les mêmes notes que sans être passé par « Modifier l\'évaluation »').toEqual(temoin.notes);
        expect(erreurs).toEqual([]);
    });
}

test('#1064 · la reprise attend d\'être réévaluée : l\'originale ouverte puis quittée compte toujours', async ({ page }) => {
    test.setTimeout(90000);
    await monter(page, { repriseVerrouillee: false });
    const depart = await lire(page);
    expect(depart.notes.sommative, 'E4 : l\'originale compte tant que sa reprise ne compte pas').toBe(68);
    await modifierOriginale(page);
    await quitter(page);
    const quittee = await lire(page);
    expect(quittee.originale).toMatchObject({ verrouillee: false, marque: true });
    expect(quittee.notes, 'la production ne sort pas de la note').toEqual(depart.notes);
});

test('#1064 · originale modifiée puis verrouillée : la marque part, la modification est au journal', async ({ page }) => {
    test.setTimeout(90000);
    await monter(page);
    await modifierOriginale(page);
    await page.evaluate(() => {
        const s = document.getElementById('eval_c2');
        s.value = 'E';
        s.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForFunction(() => !window._timerAutoSave && !window._pendingAutoSaveSnapshot, null, { timeout: 10000 });
    await attendreRepos(page, { horizon: 2000 });
    await page.evaluate(() => window.basculerVerrouillageEvaluationCourante());
    await page.waitForFunction((T) => (window.db.getSync(T + '_evaluationsSauvegardees', []).find((e) => e.id === 'EVO') || {}).verrouillee === true, T, { timeout: 10000 });
    const apres = await lire(page);
    expect(apres.originale).toMatchObject({ verrouillee: true, marque: false, remplacee: true, niveaux: 'I,E' });
    expect(apres.originale.journal).toContain('modification_post_reprise');
});

test('#1064 · « Déverrouiller » dans le formulaire, puis quittée, reprise retirée : verrouillée, elle compte', async ({ page }) => {
    test.setTimeout(90000);
    await monter(page);
    await page.evaluate(() => window.modifierEvaluation('EVO'));
    await attendreFormulaire(page, 'EVO');
    await page.evaluate(() => window.basculerVerrouillageEvaluationCourante());
    await page.waitForFunction(() => !document.getElementById('eval_c2').disabled, null, { timeout: 5000 });
    await quitter(page);
    expect((await lire(page)).originale).toMatchObject({ verrouillee: false, marque: true });
    await retirerReprise(page, 'jeton');
    const apres = await lire(page);
    expect(apres.originale).toMatchObject({ verrouillee: true, marque: false, remplacee: false });
    expect(apres.notes.sommative).toBe(68);
});

test('#1064 · une originale qui n\'était PAS verrouillée reste le brouillon qu\'elle était', async ({ page }) => {
    test.setTimeout(90000);
    await monter(page, { originaleVerrouillee: false });
    await modifierOriginale(page);
    await quitter(page);
    expect((await lire(page)).originale).toMatchObject({ verrouillee: false, marque: false });
    await retirerReprise(page, 'jeton');
    const apres = await lire(page);
    expect(apres.originale, 'restaurée sans verrou : personne ne l\'avait verrouillée').toMatchObject({ verrouillee: false, marque: false, remplacee: false });
    expect(apres.notes.sommative, 'un brouillon ne compte pas').toBe(95);
});
