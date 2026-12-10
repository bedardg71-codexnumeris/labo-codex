import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #1043 (10 déc. 2026) — de bout en bout, dans l'app chargée : les jetons et les jugements de dénotation ne passent
// ni d'un cours à l'autre, ni d'un trimestre à l'autre, et l'ancienne liste nue n'est jamais réécrite.
// Tout passe par les API des deux modules propriétaires (denotationJugements, evaluation-jetons) ; rien n'est lu
// à l'écran ici (aucun écran ne change dans ce lot).
// ↻ 10 déc. 2026 (1.273, décision de Grégoire) : le rangement est par GROUPE-COURS (`_gc_`) ; deux groupes du même
// cours ne partagent rien ; l'ancienne liste n'est lue que dans le trimestre de la date de la saisie (règle B).

const DA = '7770001';
const PRAT = 'PRAT_BANC_1043';
const saisie = (note) => ({ noteFinale: note, ciblesAtteintes: {}, justification: '', date: '2026-12-10' });

test('#1043 · ni partage entre groupes-cours, ni entre cours, ni entre trimestres ; l\'ancienne liste reste intacte, lue dans son seul trimestre', async ({ page }) => {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);

    const r = await page.evaluate(async ({ DA, PRAT, s50, s80, s90 }) => {
        const J = window.denotationJugements;
        const note = () => { const j = J.lireJugementDenotation(PRAT, DA); return j ? j.noteFinale : null; };
        // Le couple que pose l'app : le cours et son groupe-cours (`C1` → `GC_C1`, ou le groupe nommé).
        const cours = (id, gc) => { db.setSync('infoCours', { id }); db.setSync('groupeCoursActif', { id: gc || ('GC_' + id), coursId: id }); };
        const debut = (trim, date) => db.setSync(trim + '_cadreCalendrier', Object.assign({}, db.getSync(trim + '_cadreCalendrier', null), { dateDebut: date }));
        const evals = (liste) => db.setSync(cle('evaluationsSauvegardees'), liste);

        // L'ancienne liste nue, comme l'app l'écrivait avant le lot.
        const ANCIEN_JUG = { [PRAT]: { [DA]: s50 } };
        const ANCIEN_JET = { [DA]: { JETON_BANC: 1, _historique: [{ jetonId: 'JETON_BANC', action: 'attribue', date: '2026-10-01T12:00:00.000Z' }] } };
        db.setSync('jugementsDenotation', ANCIEN_JUG);
        db.setSync('jetonsEtudiants', ANCIEN_JET);

        if (!db.getSync('trimestres', []).some((t) => t.id === 'a2026')) creerTrimestre('A', '2026', true);
        changerTrimestreActif('a2026');
        debut('a2026', '2026-08-24');
        const sortie = { trimestre1: obtenirTrimestreId() };

        // Cours C1 : rien d'écrit, l'ancienne liste se lit ; puis on écrit.
        cours('C1');
        sortie.c1AvantSaisie = note();
        J.ecrireJugementDenotation(PRAT, DA, s80);
        sortie.c1 = note();
        sortie.cleC1 = J.cleDuGroupeCours();

        // Un deuxième groupe du MÊME cours C1 : la saisie du premier n'y paraît pas.
        cours('C1', 'GC_C1_B');
        sortie.c1GroupeB = note();
        cours('C1');

        // Cours C2 du même trimestre : la saisie de C1 n'y paraît pas.
        cours('C2');
        sortie.c2 = note();
        J.ecrireJugementDenotation(PRAT, DA, s90);
        sortie.c2ApresSaisie = note();
        cours('C1');
        sortie.c1ApresC2 = note();

        // Les jetons : une marque posée sur une évaluation de C1 ne compte pas en C2.
        evals([
            { id: 'E1', etudiantDA: DA, coursId: 'C1', jetonDelaiApplique: true },
            { id: 'E2', etudiantDA: DA, coursId: 'C1', jetonRepriseApplique: true },
            { id: 'E3', etudiantDA: DA, coursId: 'C2', jetonDelaiApplique: true },
            { id: 'E4', etudiantDA: DA, coursId: 'C1', groupeCoursId: 'GC_C1_B', jetonDelaiApplique: true }
        ]);
        sortie.delaiC1 = compterJetonsUtilises(DA, 'delai');
        sortie.repriseC1 = compterJetonsUtilises(DA, 'reprise');
        cours('C2');
        sortie.delaiC2 = compterJetonsUtilises(DA, 'delai');
        sortie.repriseC2 = compterJetonsUtilises(DA, 'reprise');
        cours('C1', 'GC_C1_B');
        sortie.delaiC1GroupeB = compterJetonsUtilises(DA, 'delai');

        // Un autre trimestre, même cours C1 : ni la saisie ni les marques d'A2026 n'y paraissent.
        if (!db.getSync('trimestres', []).some((t) => t.id === 'h2027')) creerTrimestre('H', '2027', false);
        changerTrimestreActif('h2027');
        debut('h2027', '2027-01-18');
        cours('C1');
        sortie.trimestre2 = obtenirTrimestreId();
        sortie.t2c1 = note();
        sortie.t2delai = compterJetonsUtilises(DA, 'delai');
        sortie.t2cle = J.cleDuGroupeCours();

        // L'ancienne liste : octet pour octet.
        sortie.ancienJugIntact = JSON.stringify(db.getSync('jugementsDenotation', null)) === JSON.stringify(ANCIEN_JUG);
        sortie.ancienJetIntact = JSON.stringify(db.getSync('jetonsEtudiants', null)) === JSON.stringify(ANCIEN_JET);
        // Le magasin des jetons personnalisés est retiré (décision du 10 déc., 16 h 56) : plus de geste ni de lecteur.
        sortie.gestesRetires = [typeof window.attribuerJetonPersonnalise, typeof window.retirerJetonPersonnalise, typeof window.lireJetonsEtudiant];
        return sortie;
    }, { DA, PRAT, s50: saisie(50), s80: saisie(80), s90: saisie(90) });

    expect([r.trimestre1, r.trimestre2]).toEqual(['a2026', 'h2027']);
    expect(r.cleC1).toBe('a2026_jugementsDenotation_gc_GC_C1');
    expect(r.t2cle).toBe('h2027_jugementsDenotation_gc_GC_C1');
    expect(r.c1AvantSaisie, 'sans saisie, l\'ancienne liste reste lisible').toBe(50);
    expect(r.c1).toBe(80);
    expect(r.c1GroupeB, 'un autre groupe du même cours ne lit pas la saisie du premier (il lit encore l\'ancienne liste)').toBe(50);
    expect(r.c2, 'la saisie de C1 ne paraît pas en C2 (on y lit encore l\'ancienne liste)').toBe(50);
    expect(r.c2ApresSaisie).toBe(90);
    expect(r.c1ApresC2, 'la saisie de C2 ne touche pas C1').toBe(80);
    expect([r.delaiC1, r.repriseC1], 'E1 et E2, sans groupe-cours, comptent dans leur cours ; E4 est à l\'autre groupe').toEqual([1, 1]);
    expect(r.delaiC1GroupeB, 'E4, et E1 qui n\'a pas de groupe-cours').toBe(2);
    expect([r.delaiC2, r.repriseC2]).toEqual([1, 0]);
    expect(r.t2c1, 'règle B : un autre trimestre ne lit ni la saisie d\'A2026 ni l\'ancienne liste datée d\'A2026').toBeNull();
    expect(r.t2delai).toBe(0);
    expect(r.ancienJugIntact, 'l\'ancienne liste des jugements n\'est jamais réécrite').toBe(true);
    expect(r.ancienJetIntact, 'l\'ancienne liste des jetons n\'est jamais réécrite').toBe(true);
    expect(r.gestesRetires, 'le magasin des jetons personnalisés n\'a plus ni geste ni lecteur ; son stock reste (ligne du dessus)').toEqual(['undefined', 'undefined', 'undefined']);
});
